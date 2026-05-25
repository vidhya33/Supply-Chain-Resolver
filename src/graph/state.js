import { Annotation, messagesStateReducer } from "@langchain/langgraph";

// We use Annotation.Root to define the exact shape of our agent's memory.
export const AgentState = Annotation.Root({
    
    // 1. The Message History (Critical for ReAct)
    // The LLM needs to remember its previous thoughts and the tool outputs.
    messages: Annotation({
        // messagesStateReducer automatically appends new messages to the existing array 
        // instead of overwriting the whole array.
        reducer: messagesStateReducer,
        default: () => [],
    }),

    // 2. The Initial Trigger Data
    // We store the context of the supply chain delay here so the agent can reference it.
    disruption_alert: Annotation({
        // This reducer simply overwrites the old state with the new state (if provided).
        reducer: (currentState, newState) => newState ?? currentState,
        default: () => "No active disruption.",
    }),

    // 3. The Human-in-the-Loop Flag
    // We will use this later to determine if the human manager clicked "Approve".
    approval_status: Annotation({
        reducer: (currentState, newState) => newState ?? currentState,
        default: () => "pending", // Can be 'pending', 'approved', or 'denied'
    })
});