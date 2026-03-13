// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title FutureYieldToken
 * @dev Method 2: Future Yield Tokenization (PT/YT)
 * 
 * Inspired by Pendle. Tokenizes future plastic credit revenue.
 * - PT (Principal Token): Fixed yield, buy at discount, redeem at par
 * - YT (Yield Token): Variable upside, captures credit price speculation
 * 
 * Solves the capital gap: Plants get working capital today for future production
 */
contract FutureYieldToken is ERC1155, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // Stablecoin (USDC)
    IERC20 public immutable stableToken;

    // Token types
    uint256 public constant PT_TYPE = 1; // Principal Token
    uint256 public constant YT_TYPE = 2; // Yield Token

    // Pledge struct
    struct Pledge {
        address plant;              // Plant that pledged
        uint256 creditAmount;       // Number of credits pledged
        uint256 maturityDate;       // When credits should be delivered
        uint256 principalValue;     // USDC value at discount (what PT buyer pays)
        uint256 parValue;           // USDC value at maturity (PT redemption value)
        uint256 ptTokenId;          // ERC1155 token ID for PT
        uint256 ytTokenId;          // ERC1155 token ID for YT
        address ptHolder;           // Current PT holder
        address ytHolder;           // Current YT holder
        bool isPTRedeemed;
        bool isYTRedeemed;
        bool isDefaulted;
    }

    // Pledge ID counter
    uint256 private _pledgeIdCounter;

    // Pledge ID => Pledge
    mapping(uint256 => Pledge) public pledges;

    // Token ID => Pledge ID mapping
    mapping(uint256 => uint256) public tokenToPledge;

    // Default discount rate (20% = buy at $12, redeem at $15)
    uint256 public defaultDiscountRate = 2000; // basis points

    // Current credit price for YT valuation
    uint256 public creditPriceUSD = 15 * 1e6; // $15 in USDC decimals

    // Events
    event PledgeCreated(uint256 indexed pledgeId, address indexed plant, uint256 creditAmount, uint256 maturityDate);
    event PTMinted(uint256 indexed pledgeId, uint256 tokenId, address indexed buyer, uint256 principalPaid);
    event YTMinted(uint256 indexed pledgeId, uint256 tokenId, address indexed buyer, uint256 pricePaid);
    event PTRedeemed(uint256 indexed pledgeId, address indexed holder, uint256 parValue);
    event YTRedeemed(uint256 indexed pledgeId, address indexed holder, uint256 yieldValue);
    event PledgeDefaulted(uint256 indexed pledgeId);
    event CreditPriceUpdated(uint256 newPrice);

    constructor(address _stableToken) ERC1155("") Ownable(msg.sender) {
        require(_stableToken != address(0), "Invalid address");
        stableToken = IERC20(_stableToken);
    }

    // ============================================
    // ADMIN FUNCTIONS
    // ============================================

    /**
     * @dev Update credit price (would be oracle in production)
     */
    function setCreditPrice(uint256 newPrice) external onlyOwner {
        require(newPrice > 0, "Invalid price");
        creditPriceUSD = newPrice;
        emit CreditPriceUpdated(newPrice);
    }

    /**
     * @dev Update default discount rate
     */
    function setDiscountRate(uint256 rate) external onlyOwner {
        require(rate >= 500 && rate <= 5000, "5-50% range");
        defaultDiscountRate = rate;
    }

    /**
     * @dev Mark pledge as defaulted (plant failed to deliver)
     */
    function markDefaulted(uint256 pledgeId) external onlyOwner {
        Pledge storage pledge = pledges[pledgeId];
        require(pledge.plant != address(0), "Pledge not found");
        require(block.timestamp > pledge.maturityDate + 30 days, "Grace period");
        require(!pledge.isPTRedeemed, "Already redeemed");

        pledge.isDefaulted = true;
        emit PledgeDefaulted(pledgeId);
    }

    // ============================================
    // PLANT FUNCTIONS
    // ============================================

    /**
     * @dev Plant pledges future credits to get cash now
     */
    function createPledge(
        uint256 creditAmount,
        uint256 maturityDate
    ) external nonReentrant returns (uint256 pledgeId) {
        require(creditAmount > 0, "Zero amount");
        require(maturityDate > block.timestamp + 30 days, "Min 30 days maturity");
        require(maturityDate < block.timestamp + 365 days, "Max 1 year maturity");

        pledgeId = ++_pledgeIdCounter;

        // Calculate values
        uint256 parValue = creditAmount * creditPriceUSD;
        uint256 principalValue = parValue * (10000 - defaultDiscountRate) / 10000;

        // Generate token IDs
        uint256 ptTokenId = pledgeId * 2;
        uint256 ytTokenId = pledgeId * 2 + 1;

        pledges[pledgeId] = Pledge({
            plant: msg.sender,
            creditAmount: creditAmount,
            maturityDate: maturityDate,
            principalValue: principalValue,
            parValue: parValue,
            ptTokenId: ptTokenId,
            ytTokenId: ytTokenId,
            ptHolder: address(0),
            ytHolder: address(0),
            isPTRedeemed: false,
            isYTRedeemed: false,
            isDefaulted: false
        });

        tokenToPledge[ptTokenId] = pledgeId;
        tokenToPledge[ytTokenId] = pledgeId;

        emit PledgeCreated(pledgeId, msg.sender, creditAmount, maturityDate);
    }

    // ============================================
    // INVESTOR FUNCTIONS
    // ============================================

    /**
     * @dev Buy PT (Principal Token) - Fixed yield investment
     * Pay principalValue now, receive parValue at maturity
     */
    function buyPT(uint256 pledgeId) external nonReentrant {
        Pledge storage pledge = pledges[pledgeId];
        require(pledge.plant != address(0), "Pledge not found");
        require(pledge.ptHolder == address(0), "PT already sold");
        require(block.timestamp < pledge.maturityDate, "Expired");

        // Transfer principal to plant
        stableToken.safeTransferFrom(msg.sender, pledge.plant, pledge.principalValue);

        // Mint PT to buyer
        pledge.ptHolder = msg.sender;
        _mint(msg.sender, pledge.ptTokenId, 1, "");

        emit PTMinted(pledgeId, pledge.ptTokenId, msg.sender, pledge.principalValue);
    }

    /**
     * @dev Buy YT (Yield Token) - Speculative investment
     * Captures upside if credit price increases
     */
    function buyYT(uint256 pledgeId, uint256 price) external nonReentrant {
        Pledge storage pledge = pledges[pledgeId];
        require(pledge.plant != address(0), "Pledge not found");
        require(pledge.ytHolder == address(0), "YT already sold");
        require(block.timestamp < pledge.maturityDate, "Expired");
        require(price > 0, "Invalid price");

        // Transfer price to plant (additional capital)
        stableToken.safeTransferFrom(msg.sender, pledge.plant, price);

        // Mint YT to buyer
        pledge.ytHolder = msg.sender;
        _mint(msg.sender, pledge.ytTokenId, 1, "");

        emit YTMinted(pledgeId, pledge.ytTokenId, msg.sender, price);
    }

    /**
     * @dev Redeem PT at maturity for par value
     */
    function redeemPT(uint256 pledgeId) external nonReentrant {
        Pledge storage pledge = pledges[pledgeId];
        require(pledge.ptHolder == msg.sender, "Not PT holder");
        require(block.timestamp >= pledge.maturityDate, "Not mature");
        require(!pledge.isPTRedeemed, "Already redeemed");
        require(!pledge.isDefaulted, "Pledge defaulted");

        pledge.isPTRedeemed = true;

        // Burn PT
        _burn(msg.sender, pledge.ptTokenId, 1);

        // Pay par value from contract (plant should have deposited)
        stableToken.safeTransfer(msg.sender, pledge.parValue);

        emit PTRedeemed(pledgeId, msg.sender, pledge.parValue);
    }

    /**
     * @dev Redeem YT for yield above par (if price increased)
     */
    function redeemYT(uint256 pledgeId) external nonReentrant {
        Pledge storage pledge = pledges[pledgeId];
        require(pledge.ytHolder == msg.sender, "Not YT holder");
        require(block.timestamp >= pledge.maturityDate, "Not mature");
        require(!pledge.isYTRedeemed, "Already redeemed");
        require(!pledge.isDefaulted, "Pledge defaulted");

        pledge.isYTRedeemed = true;

        // Burn YT
        _burn(msg.sender, pledge.ytTokenId, 1);

        // Calculate yield (current value - par value)
        uint256 currentValue = pledge.creditAmount * creditPriceUSD;
        uint256 yieldValue = currentValue > pledge.parValue ? currentValue - pledge.parValue : 0;

        if (yieldValue > 0) {
            stableToken.safeTransfer(msg.sender, yieldValue);
        }

        emit YTRedeemed(pledgeId, msg.sender, yieldValue);
    }

    /**
     * @dev Plant deposits capital to cover PT redemption
     */
    function depositForRedemption(uint256 pledgeId) external nonReentrant {
        Pledge storage pledge = pledges[pledgeId];
        require(pledge.plant == msg.sender, "Not plant");
        
        // Calculate total needed (par + potential yield)
        uint256 currentValue = pledge.creditAmount * creditPriceUSD;
        uint256 totalNeeded = currentValue > pledge.parValue ? currentValue : pledge.parValue;
        
        // Already have principalValue, need the rest
        uint256 additionalNeeded = totalNeeded - pledge.principalValue;
        
        if (additionalNeeded > 0) {
            stableToken.safeTransferFrom(msg.sender, address(this), additionalNeeded);
        }
    }

    // ============================================
    // VIEW FUNCTIONS
    // ============================================

    /**
     * @dev Get pledge info
     */
    function getPledgeInfo(uint256 pledgeId) external view returns (
        address plant,
        uint256 creditAmount,
        uint256 maturityDate,
        uint256 principalValue,
        uint256 parValue,
        bool isPTSold,
        bool isYTSold,
        bool isPTRedeemed,
        bool isYTRedeemed
    ) {
        Pledge storage p = pledges[pledgeId];
        return (
            p.plant,
            p.creditAmount,
            p.maturityDate,
            p.principalValue,
            p.parValue,
            p.ptHolder != address(0),
            p.ytHolder != address(0),
            p.isPTRedeemed,
            p.isYTRedeemed
        );
    }

    /**
     * @dev Get PT/YT current values
     */
    function getTokenValues(uint256 pledgeId) external view returns (
        uint256 ptValue,
        uint256 ytValue
    ) {
        Pledge storage p = pledges[pledgeId];
        uint256 currentValue = p.creditAmount * creditPriceUSD;
        
        // PT value = par value (fixed at maturity)
        ptValue = p.parValue;
        
        // YT value = upside potential
        ytValue = currentValue > p.parValue ? currentValue - p.parValue : 0;
    }

    /**
     * @dev Token URI
     */
    function uri(uint256 tokenId) public view override returns (string memory) {
        uint256 pledgeId = tokenToPledge[tokenId];
        bool isPT = tokenId % 2 == 0;
        
        // Return placeholder URI (would be IPFS in production)
        return string(abi.encodePacked(
            "https://fluxava.io/api/tokens/",
            isPT ? "pt/" : "yt/",
            _toString(pledgeId)
        ));
    }

    function _toString(uint256 value) internal pure returns (string memory) {
        if (value == 0) return "0";
        uint256 temp = value;
        uint256 digits;
        while (temp != 0) {
            digits++;
            temp /= 10;
        }
        bytes memory buffer = new bytes(digits);
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        return string(buffer);
    }
}
