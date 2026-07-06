import { useOutletContext } from "react-router-dom";
import Hotspot from "../../components/Hotspot";
import { hotspots } from "../../data/classroomContent";
import "./SideWallScene.css";

export default function BackWallScene() {
  const { openActivity } = useOutletContext();

  return (
    <div className="room-view">
      <div className="room-view__surface side-wall-surface side-wall-surface--back">
        <h2 className="side-wall-surface__heading">Rules &amp; Word Wall</h2>
        {hotspots.back.map((h) => (
          <Hotspot key={h.id} {...h} onOpenActivity={openActivity} />
        ))}
      </div>
      <span className="room-view__title">Back wall</span>
    </div>
  );
}
