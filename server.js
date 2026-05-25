import express from 'express';
import cors from 'cors';
import { HumanMessage } from "@langchain/core/messages";
import { app as agentApp } from "./src/graph/agent.js";

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// ==========================================
// ROUTE 1: Start the Agent (The Trigger)
// ==========================================
app.post('/api/disruption', async (req, res) => {
    try {
        const { thread_id, delay_details } = req.body;

        if (!thread_id || !delay_details) {
            return res.status(400).json({ error: "Missing thread_id or delay_details in request body." });
        }

        const config = { configurable: { thread_id: thread_id } };

        // 1. Give the agent strict instructions along with the dynamic delay details
        const initialState = {
            disruption_alert: delay_details,
            messages: [
                new HumanMessage(
                    `${delay_details} ` +
                    "Check our local factory inventory. If we will run out before the ship arrives, " +
                    "find an air-freight backup supplier. " +
                    "CRITICAL SYSTEM INSTRUCTION: If you find a backup supplier, you MUST immediately call the 'execute_purchase_order' tool. Do NOT ask for permission in text."
                )
            ]
        };

        console.log(`\n[Server] Starting agent for thread: ${thread_id}`);
        
        // 2. Run the agent
        let currentState = await agentApp.invoke(initialState, config);
        
        // 3. Check if it hit the breakpoint
        const nextNodes = (await agentApp.getState(config)).next;
        
        if (nextNodes.includes("dangerous_tools")) {
            // Extract the tool details to show the user
            const messages = currentState.messages;
            const toolCall = messages[messages.length - 1].tool_calls[0];
            
            console.log(`[Server] Agent paused. Awaiting human approval for ${toolCall.name}.`);
            
            // Return a response immediately so the HTTP request doesn't hang
            return res.json({
                status: "PAUSED_FOR_APPROVAL",
                message: "The AI requires human authorization to proceed.",
                pending_action: toolCall.name,
                action_details: toolCall.args
            });
        }

        // If it didn't pause, it means the crisis was resolved without spending money
        const finalMessage = currentState.messages[currentState.messages.length - 1].content;
        return res.json({ status: "COMPLETED", result: finalMessage });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

// ==========================================
// ROUTE 2: Approve the Action (The Button)
// ==========================================
app.post('/api/approve', async (req, res) => {
    try {
        const { thread_id } = req.body;

        if (!thread_id) {
            return res.status(400).json({ error: "Missing thread_id." });
        }

        const config = { configurable: { thread_id: thread_id } };
        
        // 1. Verify the graph is actually waiting for approval
        const nextNodes = (await agentApp.getState(config)).next;
        if (!nextNodes.includes("dangerous_tools")) {
            return res.status(400).json({ error: "This thread is not currently paused for approval." });
        }

        console.log(`\n[Server] Human approval received. Resuming thread: ${thread_id}...`);
        
        // 2. Pass 'null' to resume execution
        let currentState = await agentApp.invoke(null, config);
        
        // 3. Get the final response
        const finalMessage = currentState.messages[currentState.messages.length - 1].content;
        
        return res.json({ status: "COMPLETED", result: finalMessage });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Supply Chain Resolver API running on http://localhost:${PORT}`);
});