import { useOutletContext } from "react-router-dom";
import Hotspot from "../../components/Hotspot";
import { hotspots } from "../../data/classroomContent";
import "./DeskScene.css";

export default function DeskScene() {
  const { openActivity } = useOutletContext();

  return (
    <div className="room-view">
      <div className="room-view__surface desk-surface">
        <div className="desk-surface__notebook" aria-hidden="true" />
        <h2 className="desk-surface__heading">Your Desk</h2>
        {hotspots.desk.map((h) => (
          <Hotspot key={h.id} {...h} theme="light" onOpenActivity={openActivity} />
        ))}
      </div>
      <span className="room-view__title">Your desk</span>
    </div>
  );
}
