import { createSuccessResponse } from "../utils/apiResponse";

// All values below are fictional demo data for frontend testing only.
export const mockTraditionalVsAI = {
  traditional: {
    label: "Traditional Method",
    metrics: { foodDistributed: 720, deliveryCost: 1250, foodWaste: 18, demandSatisfaction: 76 },
    assignments: [
      { id: "traditional-1", provider_name: "Provider A", recipient_name: "Recipient 1", food: "Vegetables", quantity: 300 },
      { id: "traditional-2", provider_name: "Provider B", recipient_name: "Recipient 2", food: "Bread", quantity: 420 },
    ],
  },
  ai: {
    label: "AI Optimization",
    metrics: { foodDistributed: 850, deliveryCost: 980, foodWaste: 9, demandSatisfaction: 92 },
    assignments: [
      { id: "ai-1", provider_name: "Provider A", recipient_name: "Recipient 2", food: "Vegetables", quantity: 350 },
      { id: "ai-2", provider_name: "Provider B", recipient_name: "Recipient 1", food: "Bread", quantity: 500 },
    ],
  },
};

export const mockCspResults = {
  assignments: [
    { id: "csp-1", provider_name: "Provider A", recipient_name: "Recipient 1", food: "Vegetables", quantity: 120 },
    { id: "csp-2", provider_name: "Provider B", recipient_name: "Recipient 2", food: "Bread", quantity: 80 },
    { id: "csp-3", provider_name: "Provider C", recipient_name: "Recipient 3", food: "Fruits", quantity: 150 },
  ],
  constraints: [
    { id: "constraint-1", name: "Provider Capacity", description: "Assigned quantity does not exceed provider capacity.", satisfied: true },
    { id: "constraint-2", name: "Recipient Demand", description: "Allocated food matches recipient demand.", satisfied: true },
    { id: "constraint-3", name: "Delivery Availability", description: "Delivery route is available for this assignment.", satisfied: true },
  ],
};

export const mockSearchResults = {
  bfs: { path: ["Start", "Node A", "Node B", "Goal"], total_cost: 15, explored_nodes: 8, steps: [{ node: "Start", cost: 0 }, { node: "Node A", cost: 4 }, { node: "Node B", cost: 9 }, { node: "Goal", cost: 15 }] },
  ucs: { path: ["Start", "Node C", "Node D", "Goal"], total_cost: 10, explored_nodes: 11, steps: [{ node: "Start", cost: 0 }, { node: "Node C", cost: 2 }, { node: "Node D", cost: 6 }, { node: "Goal", cost: 10 }] },
  astar: { path: ["Start", "Node A", "Node C", "Goal"], total_cost: 12, explored_nodes: 7, steps: [{ node: "Start", cost: 0, heuristic: 12, total: 12 }, { node: "Node A", cost: 3, heuristic: 7, total: 10 }, { node: "Node C", cost: 8, heuristic: 2, total: 10 }, { node: "Goal", cost: 12, heuristic: 0, total: 12 }] },
};

export const mockAnalysisResponse = createSuccessResponse(
  {
    traditionalVsAI: mockTraditionalVsAI,
    csp: mockCspResults,
    search: mockSearchResults,
    clustering: {
      clusters: [
        { cluster_id: "cluster-1", label: "High Demand", members_count: 8, centroid: { x: 27.2, y: 33.8 }, items: ["Hope Charity", "Community Kitchen"] },
        { cluster_id: "cluster-2", label: "Medium Demand", members_count: 6, centroid: { x: 27.25, y: 33.86 }, items: ["Al Noor Charity"] },
        { cluster_id: "cluster-3", label: "Low Demand", members_count: 4, centroid: { x: 27.3, y: 33.9 }, items: ["Helping Hands"] },
      ],
    },
    supervised: {
      mode: "regression",
      modelName: "Food Demand Prediction (Demo)",
      algorithm: "Random Forest",
      metrics: { mae: 4.2, rmse: 6.1, r2: 0.91 },
      actualVsPredicted: [
        { id: 1, actual: 40, predicted: 42 }, { id: 2, actual: 60, predicted: 58 },
        { id: 3, actual: 80, predicted: 84 }, { id: 4, actual: 50, predicted: 48 },
        { id: 5, actual: 100, predicted: 96 },
      ],
      predictions: [
        { id: 1, recipient: "Hope Charity", foodType: "Vegetables", actual: 40, predicted: 42, confidence: 94 },
        { id: 2, recipient: "Community Kitchen", foodType: "Rice", actual: 60, predicted: 58, confidence: 91 },
        { id: 3, recipient: "Al Noor Charity", foodType: "Bread", actual: 80, predicted: 84, confidence: 96 },
      ],
    },
    map: {
      locations: [
        { id: "p1", name: "Fresh Restaurant", type: "provider", latitude: 27.2579, longitude: 33.8116, address: "Hurghada, Egypt", availableFood: 120 },
        { id: "p2", name: "Food Donation Center", type: "provider", latitude: 27.265, longitude: 33.817, address: "Hurghada, Egypt", availableFood: 80 },
        { id: "r1", name: "Hope Charity", type: "recipient", latitude: 27.251, longitude: 33.805, address: "Hurghada, Egypt", requiredFood: 60 },
        { id: "r2", name: "Community Kitchen", type: "recipient", latitude: 27.27, longitude: 33.825, address: "Hurghada, Egypt", requiredFood: 50 },
      ],
      routes: [
        { id: "route1", name: "Route 1", path: ["p1", "r1"], distance: "3.2 km", duration: "12 min" },
        { id: "route2", name: "Route 2", path: ["p2", "r2"], distance: "2.8 km", duration: "10 min" },
      ],
    },
  },
  { source: "mock", generatedAt: "2026-11-23T12:00:00Z", demo: true }
);
