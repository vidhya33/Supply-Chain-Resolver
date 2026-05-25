import { app } from "./src/graph/agent.js";
import { HumanMessage } from "@langchain/core/messages";
import * as readline from "readline";

// Setup for prompting the terminal
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});
const askQuestion = (query) => new Promise((resolve) => rl.question(query, resolve));

async function runSimulation() {
    console.log("=== STARTING SUPPLY CHAIN RESOLVER SIMULATION ===\n");

    // 1. THE THREAD ID (Crucial for memory)
    // The database uses this ID to save and retrieve this specific conversation.
    const config = { configurable: { thread_id: "crisis-thread-001" } };

   // 1. Define the initial state of our crisis (Explicitly mentioning the batteries)
    const initialState = {
        disruption_alert: "Vessel 404 from Taiwan is delayed by 14 days due to weather.",
        messages: [
            new HumanMessage(
                "Vessel 404 from Taiwan is delayed by 14 days due to weather. " +
                "We know this shipment contains our critical order of lithium batteries. " +
                "Check our local factory inventory. If we will run out before the ship arrives, " +
                "find an air-freight backup supplier. " +
                "CRITICAL SYSTEM INSTRUCTION: If you find a backup supplier, you MUST immediately call the 'execute_purchase_order' tool. Do NOT ask for permission in text. Call the tool directly; the backend framework will automatically pause to secure human approval."
            )
        ]
    };

    try {
       // We invoke the app. It will run until it hits the 'tools' breakpoint.
        let currentState = await app.invoke(initialState, config);

        // 2. THE HUMAN-IN-THE-LOOP CHECK
        while (true) {
            // We ask the database: "What is the graph scheduled to do next?"
            const nextNodes = (await app.getState(config)).next;
            
            // If the array is empty, the graph has reached the END node. We break the loop.
            if (nextNodes.length === 0) {
                break;
            }

           // WE NOW ONLY INTERVENE FOR DANGEROUS TOOLS
            if (nextNodes.includes("dangerous_tools")) {
                const messages = currentState.messages;
                const toolCall = messages[messages.length - 1].tool_calls[0];

                console.log(`\n🛑 CRITICAL ACTION PENDING 🛑`);
                console.log(`Action: ${toolCall.name}`);
                console.log(`Details: ${JSON.stringify(toolCall.args)}`);
                
                const answer = await askQuestion(`\nType 'Y' to authorize spending this money: `);
                
                if (answer.toLowerCase() === 'y') {
                    console.log("\n--- FINANCIAL APPROVAL GRANTED ---");
                    currentState = await app.invoke(null, config);
                } else {
                    console.log("Human denied the action. Halting.");
                    break;
                }
            }
        }

        console.log("\n=== FINAL AGENT EXECUTION SUMMARY ===");
        const finalMessages = currentState.messages;
        console.log(finalMessages[finalMessages.length - 1].content);
        
    } catch (error) {
        console.error("Simulation error occurred:", error);
    } finally {
        rl.close();
    }
}

runSimulation();