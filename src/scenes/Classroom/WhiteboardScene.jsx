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
        <div className="whiteboard-surface__tray" aria-hidden="true" />

        <div className="whiteboard-surface__writing">
          <p className="whiteboard-surface__date">Tuesday, July 7</p>
          <h1 className="whiteboard-surface__title">Unit 4: Talking About the Past</h1>
          <ul className="whiteboard-surface__agenda">
            <li>Warm-up: Yesterday I ___</li>
            <li>Grammar: past tense verbs</li>
            <li>Listening station practice</li>
            <li>Exit ticket before the bell</li>
          </ul>
          <p className="whiteboard-surface__signoff">— Ms. Rivera</p>
        </div>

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
      <span className="room-view__title">Whiteboard</span>
    </div>
  );
}
