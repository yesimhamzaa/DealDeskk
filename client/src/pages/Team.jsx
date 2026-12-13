import { useEffect, useState } from "react";
import * as api from "../api.js";

// Manager-only page: lists everyone in the agency.
export default function Team() {
  const [team, setTeam] = useState([]);

  useEffect(() => {
    api.getTeam().then(setTeam);
  }, []);

  return (
    <>
      <h3 className="section-title">Your agency team <span className="count">{team.length}</span></h3>
      {team.map((member) => (
        <div className="card item" key={member._id}>
          <div className="item-top">
            <div>
              <h4>{member.name}</h4>
              <p className="muted">{member.email}</p>
            </div>
            <span className={`status status-${member.role === "manager" ? "active" : "new"}`}>{member.role}</span>
          </div>
        </div>
      ))}
    </>
  );
}
