// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract ArcMatchfund {
    struct Pool { address creator; string title; uint256 goal; uint256 raised; bool closed; uint256 at; }
    Pool[] public pools;
    mapping(uint256 => uint256) public backers;
    mapping(address => uint256[]) private mineMap;
    event Created(uint256 indexed id, address indexed creator, uint256 goal);
    event Funded(uint256 indexed id, address indexed who, uint256 amount);
    function create(string calldata title, uint256 goal) external returns (uint256 id) {
        id = pools.length;
        pools.push(Pool(msg.sender, title, goal, 0, false, block.timestamp));
        mineMap[msg.sender].push(id);
        emit Created(id, msg.sender, goal);
    }
    function fund(uint256 id) external payable {
        Pool storage p = pools[id];
        require(!p.closed, "Closed"); require(msg.value > 0, "Zero");
        p.raised += msg.value; backers[id]++;
        emit Funded(id, msg.sender, msg.value);
    }
    function withdraw(uint256 id) external {
        Pool storage p = pools[id];
        require(msg.sender == p.creator, "Not creator"); require(!p.closed, "Closed");
        p.closed = true; uint256 amt = p.raised;
        (bool ok,) = payable(p.creator).call{value: amt}(""); require(ok, "fail");
    }
    function get(uint256 id) external view returns (Pool memory) { return pools[id]; }
    function getMine(address u) external view returns (uint256[] memory) { return mineMap[u]; }
    function total() external view returns (uint256) { return pools.length; }
}
