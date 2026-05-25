import { StateGraph, START, END, MemorySaver } from "@langchain/langgraph";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { AgentState } from "./state.js";
import * as dotenv from "dotenv";

// Import all tools
import { inventoryTool } from "../tools/inventory.js";
import { supplierTool } from "../tools/supplier.js";
import { purchaseTool } from "../tools/purchase.js";

dotenv.config();

const checkpointer = new MemorySaver();
const model = new ChatGoogleGenerativeAI({ model: "gemini-2.5-flash", temperature: 0 });

// 1. SPLIT THE TOOLS INTO CATEGORIES
const safeTools = [inventoryTool, supplierTool];
const dangerousTools = [purchaseTool];
const allTools = [...safeTools, ...dangerousTools];

// We still bind ALL tools to the LLM so it knows they exist
const modelWithTools = model.bindTools(allTools);

async function agentNode(state) {
    console.log("--- AGENT IS THINKING ---");
    const response = await modelWithTools.invoke(state.messages);
    return { messages: [response] };
}

// 2. THE NEW SMART ROUTER
function shouldContinue(state) {
    const messages = state.messages;
    const lastMessage = messages[messages.length - 1];
    
    if (lastMessage.tool_calls && lastMessage.tool_calls.length > 0) {
        // Look at the specific tool the LLM wants to use
        const requestedTool = lastMessage.tool_calls[0].name;
        
        // If it is the dangerous tool, route to the dangerous node
        if (requestedTool === "execute_purchase_order") {
            return "dangerous_tools";
        }
        // Otherwise, route to the safe node
        return "safe_tools";
    }
    
    console.log("--- AGENT FINISHED REASONING ---");
    return END;
}

// 3. BUILD THE SPLIT GRAPH
const workflow = new StateGraph(AgentState)
    .addNode("agent", agentNode)
    .addNode("safe_tools", new ToolNode(safeTools))
    .addNode("dangerous_tools", new ToolNode(dangerousTools))
    .addEdge(START, "agent")
    .addConditionalEdges("agent", shouldContinue) // The router decides where to go
    .addEdge("safe_tools", "agent")               // Both tool nodes loop back to the agent
    .addEdge("dangerous_tools", "agent");

// 4. THE TARGETED BREAKPOINT
export const app = workflow.compile({ 
    checkpointer: checkpointer, 
    // Now it ONLY pauses if routed to the dangerous node
    interruptBefore: ["dangerous_tools"] 
});