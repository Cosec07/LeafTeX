import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function CreatePage() {
    const [name, setName] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const createProject = async () => {
        if (!name.trim()) return alert("Project name required!");
        setLoading(true);

        const res = await fetch("http://localhost:8086/projects/create", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({name}),
        });

        const data = await res.json();
        if (data.error) {
            alert(data.error);
            setLoading(false);
            return;
        }
        navigate(`/project/${data.id}`);
    };

    return (
       <div style={{ padding: 30 }}>
      <h1>Create New Project</h1>

      <input
        type="text"
        placeholder="Enter project name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        style={{
          width: "300px",
          padding: "10px",
          marginBottom: "20px",
          fontSize: "16px",
        }}
      />

      <br />

      <button
        onClick={createProject}
        disabled={loading}
        style={{
          padding: "12px 22px",
          fontSize: "16px",
          cursor: loading ? "not-allowed" : "pointer",
        }}
      >
        {loading ? "Creating..." : "Create Project"}
      </button>
    </div>  
    );
}