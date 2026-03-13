// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title PlasticCredit
 * @dev ERC-1155 Plastic Credit NFTs for Fluxava RWA Platform on Mantle Network
 * 
 * Each token represents 100kg of verified recycled plastic.
 * Only admin can mint. No trading/pricing logic - compliance-focused RWA.
 */
contract PlasticCredit is ERC1155, Ownable {
    
    // Token ID counter
    uint256 private _currentTokenId;
    
    // Mapping of verified companies
    mapping(address => bool) public verifiedCompanies;
    
    // Mapping of token ID to metadata URI
    mapping(uint256 => string) private _tokenURIs;
    
    // Events
    event CreditMinted(
        address indexed to,
        uint256 indexed tokenId,
        uint256 amount,
        string metadataURI
    );
    event CompanyVerified(address indexed company, bool status);
    
    constructor() ERC1155("") Ownable(msg.sender) {
        _currentTokenId = 0;
    }
    
    /**
     * @dev Mint plastic credits to a recipient
     * @param to Recipient address (typically a verified company)
     * @param amount Number of credits to mint (1 credit = 100kg plastic)
     * @param metadataURI IPFS URI containing recycling event metadata
     */
    function mintCredit(
        address to,
        uint256 amount,
        string calldata metadataURI
    ) external onlyOwner returns (uint256) {
        require(to != address(0), "Invalid recipient");
        require(amount > 0, "Amount must be positive");
        require(bytes(metadataURI).length > 0, "Metadata URI required");
        
        _currentTokenId++;
        uint256 newTokenId = _currentTokenId;
        
        _tokenURIs[newTokenId] = metadataURI;
        _mint(to, newTokenId, amount, "");
        
        emit CreditMinted(to, newTokenId, amount, metadataURI);
        
        return newTokenId;
    }
    
    /**
     * @dev Set verified status for a company
     * @param company Company wallet address
     * @param status Verification status
     */
    function setVerifiedCompany(address company, bool status) external onlyOwner {
        require(company != address(0), "Invalid address");
        verifiedCompanies[company] = status;
        emit CompanyVerified(company, status);
    }
    
    /**
     * @dev Check if a company is verified
     */
    function isVerifiedCompany(address company) external view returns (bool) {
        return verifiedCompanies[company];
    }
    
    /**
     * @dev Get metadata URI for a token
     */
    function uri(uint256 tokenId) public view override returns (string memory) {
        return _tokenURIs[tokenId];
    }
    
    /**
     * @dev Get the current token ID counter
     */
    function getCurrentTokenId() external view returns (uint256) {
        return _currentTokenId;
    }
}
