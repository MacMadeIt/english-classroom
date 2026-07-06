import { useOutletContext } from "react-router-dom";
import Hotspot from "../../components/Hotspot";
import { hotspots } from "../../data/classroomContent";
import "./SideWallScene.css";

export default function LeftWallScene() {
  const { openActivity } = useOutletContext();

  return (
    <div className="room-view">
      <div className="room-view__surface side-wall-surface side-wall-surface--left">
        {hotspots.left.map((h) => (
          <Hotspot key={h.id} {...h} onOpenActivity={openActivity} />
        ))}
      </div>
    </div>
  );
}
