// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract RankBoard {
    struct Entry {
        address player;
        string name;
        string category;
        uint256 score;
        uint256 submittedAt;
    }

    Entry[] public entries;
    mapping(address => mapping(string => uint256)) public bestScore;
    mapping(address => mapping(string => bool)) public hasEntry;
    mapping(string => bool) public categoryExists;
    string[] public categories;

    function submit(string calldata name, string calldata category, uint256 score) external returns (uint256) {
        if (!categoryExists[category]) {
            categoryExists[category] = true;
            categories.push(category);
        }
        uint256 id = entries.length;
        entries.push(Entry(msg.sender, name, category, score, block.timestamp));
        if (!hasEntry[msg.sender][category] || score > bestScore[msg.sender][category]) {
            bestScore[msg.sender][category] = score;
            hasEntry[msg.sender][category] = true;
        }
        return id;
    }

    function getTop(string calldata category, uint256 count) external view returns (Entry[] memory) {
        uint256 total = entries.length;
        uint256 found = 0;
        for (uint256 i = 0; i < total; i++) {
            if (keccak256(bytes(entries[i].category)) == keccak256(bytes(category))) found++;
        }
        uint256 n = found < count ? found : count;
        Entry[] memory result = new Entry[](n);
        uint256 idx = 0;
        for (uint256 i = total; i > 0 && idx < n; i--) {
            if (keccak256(bytes(entries[i-1].category)) == keccak256(bytes(category))) result[idx++] = entries[i-1];
        }
        return result;
    }

    function getCategories() external view returns (string[] memory) { return categories; }
    function totalEntries() external view returns (uint256) { return entries.length; }
}
