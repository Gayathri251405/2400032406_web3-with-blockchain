# Network Topology Simulator

This project demonstrates centralized, decentralized, and distributed networks using 20 nodes. The browser simulator draws each topology with SVG and measures the largest connected group after a selected node fails.

## Run the browser simulator

Open `index.html` in a browser, or open the project folder in VS Code and use Live Server. No packages or build step are required. The SHA-256 data-change demo requires a secure context; localhost/Live Server is recommended.

1. Select a network architecture.
2. Choose a node to fail (the default is the central server, first hub, or first mesh node).
3. Select **Simulate failure** to view the updated network and connected-node count.
4. In **Data hash change demo**, save a baseline, edit the text, and compare it to see whether its SHA-256 hash changed.

## Model assumptions

- **Centralized:** One server connects to 19 users. If the server fails, the remaining users are isolated.
- **Decentralized:** Four fully interconnected hubs each connect to four users. If a hub fails, its four users are isolated while the other 15 nodes remain connected.
- **Distributed:** Every node is connected to every other node. Any single-node failure leaves the remaining 19 nodes connected.

The result counts nodes in the largest connected group, including server and hub nodes when they remain available. Isolated nodes count as groups of one.

The data hash panel is a separate integrity demonstration. It computes generic SHA-256 hashes in the browser and compares the current text to a saved baseline. It does not affect topology results and does not implement Ethereum's Keccak-256 hash function.

## Run the Node.js command-line version

The original deterministic summary is also available with Node.js LTS:

```text
node network-model.js
```

Expected output:

```text
Centralized star: 1/19 connected after node 0 fails
Decentralized (four hubs): 15/19 connected after node 0 fails
Distributed mesh: 19/19 connected after node 0 fails
```
