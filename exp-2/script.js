const NODE_COUNT = 20;
const HUB_COUNT = 4;
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const descriptions = {
  centralized: "One central server connects to all 19 user nodes.",
  decentralized: "Four interconnected hubs each serve four user nodes.",
  distributed: "Every node is linked directly to every other node in a full mesh.",
};

const topologyButtons = document.querySelectorAll("[data-topology]");
const failureSelect = document.querySelector("#failed-node");
const simulateButton = document.querySelector("#simulate-button");
const networkArea = document.querySelector("#network-area");
const diagramTitle = document.querySelector("#diagram-title");
const topologyDescription = document.querySelector("#topology-description");
const resultMessage = document.querySelector("#result-message");
const connectedCount = document.querySelector("#connected-count");
const resultDetail = document.querySelector("#result-detail");
const dataInput = document.querySelector("#data-input");
const saveHashButton = document.querySelector("#save-hash-button");
const checkHashButton = document.querySelector("#check-hash-button");
const hashStatus = document.querySelector("#hash-status");
const baselineHashOutput = document.querySelector("#baseline-hash");
const currentHashOutput = document.querySelector("#current-hash");

let selectedTopology = "centralized";
let baselineDataHash = null;

function createNodes(topology) {
  if (topology === "centralized") {
    return [
      { id: 0, label: "Server", type: "server" },
      ...Array.from({ length: NODE_COUNT - 1 }, (_, index) => ({
        id: index + 1,
        label: `User ${index + 1}`,
        type: "computer",
      })),
    ];
  }

  if (topology === "decentralized") {
    return [
      ...Array.from({ length: HUB_COUNT }, (_, index) => ({
        id: index,
        label: `Hub ${index + 1}`,
        type: "hub",
      })),
      ...Array.from({ length: NODE_COUNT - HUB_COUNT }, (_, index) => ({
        id: index + HUB_COUNT,
        label: `User ${index + 1}`,
        type: "computer",
      })),
    ];
  }

  return Array.from({ length: NODE_COUNT }, (_, index) => ({
    id: index,
    label: `Node ${index + 1}`,
    type: "peer",
  }));
}

function createNetwork(topology) {
  const nodes = createNodes(topology);
  const links = [];

  function addLink(first, second) {
    links.push([first, second]);
  }

  if (topology === "centralized") {
    for (let node = 1; node < NODE_COUNT; node += 1) {
      addLink(0, node);
    }
  } else if (topology === "decentralized") {
    for (let firstHub = 0; firstHub < HUB_COUNT; firstHub += 1) {
      for (let secondHub = firstHub + 1; secondHub < HUB_COUNT; secondHub += 1) {
        addLink(firstHub, secondHub);
      }

      const firstUser = HUB_COUNT + firstHub * 4;
      for (let user = firstUser; user < firstUser + 4; user += 1) {
        addLink(firstHub, user);
      }
    }
  } else {
    for (let first = 0; first < NODE_COUNT; first += 1) {
      for (let second = first + 1; second < NODE_COUNT; second += 1) {
        addLink(first, second);
      }
    }
  }

  return { nodes, links };
}

function getConnectedComponents(network, failedNode) {
  const adjacency = network.nodes.map(() => []);

  for (const [first, second] of network.links) {
    if (first !== failedNode && second !== failedNode) {
      adjacency[first].push(second);
      adjacency[second].push(first);
    }
  }

  const visited = new Set([failedNode]);
  const components = [];

  for (const node of network.nodes) {
    if (visited.has(node.id)) {
      continue;
    }

    const component = [];
    const queue = [node.id];
    visited.add(node.id);

    for (let index = 0; index < queue.length; index += 1) {
      const current = queue[index];
      component.push(current);

      for (const neighbor of adjacency[current]) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }

    components.push(component);
  }

  return components;
}

function getNodePositions(topology, nodes) {
  if (topology === "centralized") {
    const center = { x: 450, y: 260 };
    return nodes.map((node) => {
      if (node.id === 0) {
        return center;
      }

      const angle = ((node.id - 1) / (NODE_COUNT - 1)) * Math.PI * 2 - Math.PI / 2;
      return {
        x: center.x + Math.cos(angle) * 200,
        y: center.y + Math.sin(angle) * 190,
      };
    });
  }

  if (topology === "decentralized") {
    const hubs = [
      { x: 150, y: 95 },
      { x: 350, y: 95 },
      { x: 550, y: 95 },
      { x: 750, y: 95 },
    ];

    return nodes.map((node) => {
      if (node.id < HUB_COUNT) {
        return hubs[node.id];
      }

      const userIndex = node.id - HUB_COUNT;
      const hubIndex = Math.floor(userIndex / 4);
      const positionInGroup = userIndex % 4;
      const columnOffset = positionInGroup % 2 === 0 ? -38 : 38;
      const rowOffset = positionInGroup < 2 ? 220 : 330;
      return {
        x: hubs[hubIndex].x + columnOffset,
        y: rowOffset,
      };
    });
  }

  const center = { x: 450, y: 260 };
  return nodes.map((_, index) => {
    const angle = (index / nodes.length) * Math.PI * 2 - Math.PI / 2;
    return {
      x: center.x + Math.cos(angle) * 220,
      y: center.y + Math.sin(angle) * 205,
    };
  });
}

function createSvgElement(name, attributes) {
  const element = document.createElementNS(SVG_NAMESPACE, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  return element;
}

function drawNetwork(topology, failedNode = null) {
  const network = createNetwork(topology);
  const positions = getNodePositions(topology, network.nodes);
  const svg = createSvgElement("svg", {
    viewBox: "0 0 900 520",
    role: "img",
    "aria-label": `${topology} network with ${NODE_COUNT} nodes`,
  });

  for (const [first, second] of network.links) {
    if (first === failedNode || second === failedNode) {
      continue;
    }

    const firstPosition = positions[first];
    const secondPosition = positions[second];
    const line = createSvgElement("line", {
      x1: firstPosition.x,
      y1: firstPosition.y,
      x2: secondPosition.x,
      y2: secondPosition.y,
      class: topology === "distributed" ? "network-link mesh-link" : "network-link",
    });
    svg.append(line);
  }

  for (const node of network.nodes) {
    const position = positions[node.id];
    const isFailed = node.id === failedNode;
    const group = createSvgElement("g", {
      "aria-label": isFailed ? `${node.label}, failed` : node.label,
    });
    const circle = createSvgElement("circle", {
      cx: position.x,
      cy: position.y,
      r: node.type === "hub" || node.type === "server" ? 25 : 19,
      class: `network-node ${isFailed ? "failed-node" : `node-${node.type}`}`,
    });
    group.append(circle);

    if (isFailed) {
      group.append(
        createSvgElement("line", {
          x1: position.x - 8,
          y1: position.y - 8,
          x2: position.x + 8,
          y2: position.y + 8,
          class: "failed-mark",
        }),
        createSvgElement("line", {
          x1: position.x + 8,
          y1: position.y - 8,
          x2: position.x - 8,
          y2: position.y + 8,
          class: "failed-mark",
        }),
      );
    }

    const label = createSvgElement("text", {
      x: position.x,
      y: position.y + 38,
      class: "node-label",
    });
    label.textContent = node.label;
    group.append(label);
    svg.append(group);
  }

  networkArea.replaceChildren(svg);
}

function updateFailureOptions(topology) {
  const nodes = createNodes(topology);
  const fragment = document.createDocumentFragment();

  for (const node of nodes) {
    const option = document.createElement("option");
    option.value = String(node.id);
    option.textContent = `${node.label} (node ${node.id})`;
    fragment.append(option);
  }

  failureSelect.replaceChildren(fragment);
  failureSelect.value = "0";
}

function selectTopology(topology) {
  selectedTopology = topology;
  diagramTitle.textContent = `${topology[0].toUpperCase()}${topology.slice(1)} network`;
  topologyDescription.textContent = descriptions[topology];
  updateFailureOptions(topology);
  drawNetwork(topology);

  for (const button of topologyButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.topology === topology));
  }

  resultMessage.textContent = "Select a node and run the simulation.";
  connectedCount.textContent = "—";
  resultDetail.textContent = `There are ${NODE_COUNT} nodes in this model.`;
}

function simulateFailure() {
  const failedNode = Number(failureSelect.value);
  const network = createNetwork(selectedTopology);
  const components = getConnectedComponents(network, failedNode);
  const largestComponent = Math.max(...components.map((component) => component.length));
  const survivingNodes = NODE_COUNT - 1;
  const failedLabel = network.nodes[failedNode].label;

  drawNetwork(selectedTopology, failedNode);
  resultMessage.textContent = `${failedLabel} failed. ${largestComponent} of ${survivingNodes} surviving nodes remain in the largest connected group.`;
  connectedCount.textContent = `${largestComponent}/${survivingNodes}`;
  resultDetail.textContent = `${components.length} connected group${components.length === 1 ? "" : "s"} remain. Isolated nodes count as groups of one.`;
}

async function sha256(value) {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error("SHA-256 requires a secure browser context. Open this project through localhost or Live Server.");
  }

  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function saveHashBaseline() {
  try {
    baselineDataHash = await sha256(dataInput.value);
    baselineHashOutput.textContent = baselineDataHash;
    currentHashOutput.textContent = baselineDataHash;
    hashStatus.textContent = "Baseline saved. Edit the data and compare it to check for a change.";
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    hashStatus.textContent = `Unable to save baseline: ${message}`;
    console.error("Unable to save SHA-256 baseline.", error);
  }
}

async function compareDataHash() {
  if (baselineDataHash === null) {
    hashStatus.textContent = "Save a baseline hash before comparing data.";
    return;
  }

  try {
    const currentHash = await sha256(dataInput.value);
    currentHashOutput.textContent = currentHash;
    hashStatus.textContent = currentHash === baselineDataHash
      ? "No change detected: the current hash matches the saved baseline."
      : "Data changed: the current hash differs from the saved baseline.";
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    hashStatus.textContent = `Unable to compare data: ${message}`;
    console.error("Unable to compare SHA-256 hashes.", error);
  }
}

for (const button of topologyButtons) {
  button.addEventListener("click", () => selectTopology(button.dataset.topology));
}

simulateButton.addEventListener("click", simulateFailure);
saveHashButton.addEventListener("click", saveHashBaseline);
checkHashButton.addEventListener("click", compareDataHash);
selectTopology(selectedTopology);
