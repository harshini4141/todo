import React, { useState } from "react";

function buildSummary(todos) {
  const completed = todos.filter((item) => item.completed).length;
  const pending = todos.length - completed;
  const highPriority = todos.filter((item) => item.priority === "High" && !item.completed).length;
  const workPending = todos.filter((item) => item.category === "Work" && !item.completed).length;

  return [
    `Total tasks: ${todos.length}`,
    `Completed: ${completed}, Pending: ${pending}`,
    `High priority pending: ${highPriority}`,
    `Work category pending: ${workPending}`,
    highPriority > 0 ? "Suggestion: Focus on high-priority tasks first." : "Suggestion: Keep current momentum.",
  ].join("\n");
}

export default function AIAssistant({ todos }) {
  const [prompt, setPrompt] = useState("Summarize audit results");
  const [response, setResponse] = useState("");

  function handleGenerate() {
    const summary = buildSummary(todos);
    if (prompt.toLowerCase().includes("suggest")) {
      setResponse(`${summary}\nAction Plan:\n- Finish oldest pending tasks first\n- Keep due dates realistic\n- Review overdue tasks daily`);
      return;
    }
    setResponse(summary);
  }

  return (
    <section className="ai-card fade-in">
      <h3>AI Assistant</h3>
      <p>Ask: "Summarize audit results" or "Give suggestions"</p>
      <div className="ai-controls">
        <input value={prompt} onChange={(event) => setPrompt(event.target.value)} />
        <button type="button" onClick={handleGenerate}>Generate</button>
      </div>
      <pre className="ai-output">{response || "No output yet."}</pre>
    </section>
  );
}
