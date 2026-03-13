// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title TradeFinancePool
 * @dev Method 5: Commodity Arbitrage - Pellet Trade Finance
 * 
 * Inspired by Goldfinch. Short-term inventory financing for pellet resale.
 * - Buy pellets at $0.80/kg, sell at $1.00/kg = 25% margin
 * - Yield is uncorrelated to crypto markets
 * - Backed by physical commodity with real demand
 */
contract TradeFinancePool is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // Stablecoin (USDC)
    IERC20 public immutable stableToken;

    // Pool state
    uint256 public totalCapital;
    uint256 public deployedCapital;
    uint256 public totalShares;
    uint256 public totalProfit;
    uint256 public targetAPY = 800; // 8% in basis points

    // Investor shares
    mapping(address => uint256) public investorShares;

    // Pellet order struct
    struct PelletOrder {
        bytes32 plantId;
        uint256 pelletKg;
        uint256 purchaseCost;       // What we pay the plant
        uint256 expectedRevenue;    // What we expect from manufacturer
        address manufacturer;       // Buyer
        uint256 fundedAt;
        uint256 deliveredAt;
        uint256 soldAt;
        uint256 actualRevenue;
        OrderStatus status;
    }

    enum OrderStatus {
        Funded,
        InTransit,
        Delivered,
        Sold,
        Defaulted
    }

    // Order ID counter
    uint256 private _orderIdCounter;

    // Order ID => Order
    mapping(uint256 => PelletOrder) public orders;

    // Events
    event CapitalDeposited(address indexed investor, uint256 amount, uint256 shares);
    event CapitalWithdrawn(address indexed investor, uint256 amount, uint256 shares);
    event OrderFunded(uint256 indexed orderId, bytes32 plantId, uint256 pelletKg, uint256 cost);
    event OrderDelivered(uint256 indexed orderId, address manufacturer);
    event OrderSold(uint256 indexed orderId, uint256 revenue, uint256 profit);
    event OrderDefaulted(uint256 indexed orderId);
    event ProfitDistributed(uint256 amount);

    constructor(address _stableToken) Ownable(msg.sender) {
        require(_stableToken != address(0), "Invalid address");
        stableToken = IERC20(_stableToken);
    }

    // ============================================
    // INVESTOR FUNCTIONS
    // ============================================

    /**
     * @dev Deposit capital into the trade finance pool
     */
    function deposit(uint256 amount) external nonReentrant {
        require(amount > 0, "Zero amount");

        uint256 shares;
        if (totalShares == 0) {
            shares = amount;
        } else {
            shares = (amount * totalShares) / totalCapital;
        }

        stableToken.safeTransferFrom(msg.sender, address(this), amount);

        investorShares[msg.sender] += shares;
        totalShares += shares;
        totalCapital += amount;

        emit CapitalDeposited(msg.sender, amount, shares);
    }

    /**
     * @dev Withdraw capital + accumulated profit
     */
    function withdraw(uint256 shares) external nonReentrant {
        require(shares > 0 && shares <= investorShares[msg.sender], "Invalid shares");

        uint256 amount = (shares * totalCapital) / totalShares;
        uint256 available = stableToken.balanceOf(address(this));
        require(amount <= available, "Insufficient liquidity");

        investorShares[msg.sender] -= shares;
        totalShares -= shares;
        totalCapital -= amount;

        stableToken.safeTransfer(msg.sender, amount);

        emit CapitalWithdrawn(msg.sender, amount, shares);
    }

    /**
     * @dev Get investor's current capital value
     */
    function getInvestorValue(address investor) external view returns (uint256) {
        if (totalShares == 0) return 0;
        return (investorShares[investor] * totalCapital) / totalShares;
    }

    // ============================================
    // ADMIN FUNCTIONS - Trade Operations
    // ============================================

    /**
     * @dev Fund a pellet purchase from a plant
     */
    function fundPurchase(
        bytes32 plantId,
        uint256 pelletKg,
        uint256 purchaseCost,
        uint256 expectedRevenue,
        address plant
    ) external onlyOwner nonReentrant returns (uint256 orderId) {
        require(pelletKg > 0 && purchaseCost > 0, "Invalid params");
        require(expectedRevenue > purchaseCost, "No margin");
        
        uint256 available = totalCapital - deployedCapital;
        require(purchaseCost <= available, "Insufficient capital");

        orderId = ++_orderIdCounter;

        orders[orderId] = PelletOrder({
            plantId: plantId,
            pelletKg: pelletKg,
            purchaseCost: purchaseCost,
            expectedRevenue: expectedRevenue,
            manufacturer: address(0),
            fundedAt: block.timestamp,
            deliveredAt: 0,
            soldAt: 0,
            actualRevenue: 0,
            status: OrderStatus.Funded
        });

        deployedCapital += purchaseCost;

        // Pay the plant
        stableToken.safeTransfer(plant, purchaseCost);

        emit OrderFunded(orderId, plantId, pelletKg, purchaseCost);
    }

    /**
     * @dev Mark order as delivered to manufacturer
     */
    function markDelivered(uint256 orderId, address manufacturer) external onlyOwner {
        PelletOrder storage order = orders[orderId];
        require(order.status == OrderStatus.Funded, "Not funded");
        require(manufacturer != address(0), "Invalid manufacturer");

        order.status = OrderStatus.InTransit;
        order.deliveredAt = block.timestamp;
        order.manufacturer = manufacturer;

        emit OrderDelivered(orderId, manufacturer);
    }

    /**
     * @dev Record sale completion and distribute profit
     */
    function recordSale(uint256 orderId, uint256 actualRevenue) external onlyOwner nonReentrant {
        PelletOrder storage order = orders[orderId];
        require(order.status == OrderStatus.InTransit || order.status == OrderStatus.Funded, "Invalid status");
        require(actualRevenue > 0, "Zero revenue");

        // Receive payment from manufacturer
        stableToken.safeTransferFrom(msg.sender, address(this), actualRevenue);

        order.status = OrderStatus.Sold;
        order.soldAt = block.timestamp;
        order.actualRevenue = actualRevenue;

        // Calculate profit
        uint256 profit = actualRevenue > order.purchaseCost ? actualRevenue - order.purchaseCost : 0;
        
        // Return principal to pool
        deployedCapital -= order.purchaseCost;
        
        // Add profit to pool capital (increases share value)
        totalCapital += profit;
        totalProfit += profit;

        emit OrderSold(orderId, actualRevenue, profit);
        emit ProfitDistributed(profit);
    }

    /**
     * @dev Mark order as defaulted (manufacturer didn't pay)
     */
    function markDefaulted(uint256 orderId) external onlyOwner {
        PelletOrder storage order = orders[orderId];
        require(order.status != OrderStatus.Sold && order.status != OrderStatus.Defaulted, "Invalid status");
        require(block.timestamp > order.fundedAt + 90 days, "Too early");

        order.status = OrderStatus.Defaulted;
        
        // Write off the loss
        deployedCapital -= order.purchaseCost;
        totalCapital -= order.purchaseCost;

        emit OrderDefaulted(orderId);
    }

    // ============================================
    // VIEW FUNCTIONS
    // ============================================

    /**
     * @dev Get pool statistics
     */
    function getPoolStats() external view returns (
        uint256 _totalCapital,
        uint256 _deployedCapital,
        uint256 _availableCapital,
        uint256 _totalProfit,
        uint256 _utilizationRate
    ) {
        _totalCapital = totalCapital;
        _deployedCapital = deployedCapital;
        _availableCapital = totalCapital - deployedCapital;
        _totalProfit = totalProfit;
        _utilizationRate = totalCapital > 0 ? (deployedCapital * 10000) / totalCapital : 0;
    }

    /**
     * @dev Get order info
     */
    function getOrderInfo(uint256 orderId) external view returns (
        bytes32 plantId,
        uint256 pelletKg,
        uint256 purchaseCost,
        uint256 expectedRevenue,
        uint256 actualRevenue,
        OrderStatus status
    ) {
        PelletOrder storage o = orders[orderId];
        return (
            o.plantId,
            o.pelletKg,
            o.purchaseCost,
            o.expectedRevenue,
            o.actualRevenue,
            o.status
        );
    }

    /**
     * @dev Calculate current APY based on realized profit
     */
    function getCurrentAPY() external view returns (uint256) {
        if (totalCapital == 0 || totalProfit == 0) return targetAPY;
        
        // Simplified: profit / capital * 10000 for basis points
        // In production, would factor in time
        return (totalProfit * 10000) / totalCapital;
    }
}
