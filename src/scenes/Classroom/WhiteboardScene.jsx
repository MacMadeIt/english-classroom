import { useOutletContext } from "react-router-dom";
import Hotspot from "../../components/Hotspot";
import ClockHotspot from "../../components/ClockHotspot";
import { hotspots } from "../../data/classroomContent";
import "./WhiteboardScene.css";

export default function WhiteboardScene() {
  const { openActivity } = useOutletContext();

  return (
    <div className="room-view">
      <div className="room-view__surface whiteboard-surface">
        {hotspots.front.map((h) =>
          h.type === "clock" ? (
            <ClockHotspot key={h.id} {...h} onOpenActivity={openActivity} />
          ) : (
            <Hotspot
              key={h.id}
              {...h}
              theme="light"
              onOpenActivity={openActivity}
            />
          )
        )}
      </div>
    </div>
  );
}
