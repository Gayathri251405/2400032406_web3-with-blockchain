const NODE_COUNT = 20;
const HUB_COUNT = 4;

function createNetwork(nodeCount) {
  return Array.from({ length: nodeCount }, () => new Set());
}

function connect(network, first, second) {
  network[first].add(second);
  network[second].add(first);
}

function createStar() {
  const network = createNetwork(NODE_COUNT);

  for (let node = 1; node < NODE_COUNT; node += 1) {
    connect(network, 0, node);
  }

  return network;
}

function createFourHubNetwork() {
  const network = createNetwork(NODE_COUNT);

  // Nodes 0-3 are hubs; each hub serves four of the remaining nodes.
  for (let firstHub = 0; firstHub < HUB_COUNT; firstHub += 1) {
    for (let secondHub = firstHub + 1; secondHub < HUB_COUNT; secondHub += 1) {
      connect(network, firstHub, secondHub);
    }

    const firstUser = HUB_COUNT + firstHub * 4;
    for (let user = firstUser; user < firstUser + 4; user += 1) {
      connect(network, firstHub, user);
    }
  }

  return network;
}

function createMesh() {
  const network = createNetwork(NODE_COUNT);

  for (let first = 0; first < NODE_COUNT; first += 1) {
    for (let second = first + 1; second < NODE_COUNT; second += 1) {
      connect(network, first, second);
    }
  }

  return network;
}

function largestConnectedGroup(network, failedNode) {
  const visited = new Set([failedNode]);
  let largestGroup = 0;

  for (let start = 0; start < network.length; start += 1) {
    if (visited.has(start)) {
      continue;
    }

    let groupSize = 0;
    const queue = [start];
    visited.add(start);

    for (let index = 0; index < queue.length; index += 1) {
      const node = queue[index];
      groupSize += 1;

      for (const neighbor of network[node]) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }

    largestGroup = Math.max(largestGroup, groupSize);
  }

  return largestGroup;
}

const scenarios = [
  { name: "Centralized star", network: createStar(), failedNode: 0 },
  { name: "Decentralized (four hubs)", network: createFourHubNetwork(), failedNode: 0 },
  { name: "Distributed mesh", network: createMesh(), failedNode: 0 },
];

for (const scenario of scenarios) {
  const connected = largestConnectedGroup(scenario.network, scenario.failedNode);
  const remaining = NODE_COUNT - 1;
  console.log(`${scenario.name}: ${connected}/${remaining} connected after node ${scenario.failedNode} fails`);
}
