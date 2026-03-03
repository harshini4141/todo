import React, { useMemo } from "react";

function getBadges(points) {
  const badges = [];
  if (points >= 50) badges.push("🔥 Consistency Starter");
  if (points >= 120) badges.push("🚀 Productivity Pro");
  if (points >= 220) badges.push("🏆 Audit Champion");
  return badges;
}

export default function GamificationDashboard({ todos, username }) {
  const { points, onTimeCount, badges, leaderboard } = useMemo(() => {
    const completed = todos.filter((item) => item.completed);
    const onTime = completed.filter((item) => {
      if (!item.due_date || !item.updated_at) return false;
      return new Date(item.updated_at).getTime() <= new Date(item.due_date).getTime();
    });

    const points = completed.length * 10 + onTime.length * 5;
    const badges = getBadges(points);
    const leaderboard = [
      { name: username || "You", points },
      { name: "Alex", points: Math.max(0, points - 15) },
      { name: "Sam", points: Math.max(0, points - 30) },
    ].sort((a, b) => b.points - a.points);

    return { points, onTimeCount: onTime.length, badges, leaderboard };
  }, [todos, username]);

  const progress = Math.min(100, Math.round((points / 250) * 100));

  return (
    <section className="game-card fade-in">
      <h3>Gamification Dashboard</h3>
      <p>Points: <strong>{points}</strong> (On-time bonuses: {onTimeCount})</p>
      <div className="progress-wrap">
        <div className="progress-bar" style={{ width: `${progress}%` }} />
      </div>
      <div className="badge-wrap">
        {badges.length ? badges.map((badge) => <span key={badge} className="badge-chip">{badge}</span>) : <span>No badges yet</span>}
      </div>
      <h4>Leaderboard</h4>
      <ol className="leaderboard">
        {leaderboard.map((entry) => (
          <li key={entry.name}>
            <span>{entry.name}</span>
            <strong>{entry.points}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}
