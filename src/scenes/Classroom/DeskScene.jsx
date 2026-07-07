import { useOutletContext } from "react-router-dom";
import EditableHotspotLayer from "../../components/EditableHotspotLayer";
import { useLiveHotspots } from "../../hooks/useLiveHotspots";
import "./DeskScene.css";

export default function DeskScene() {
  const { openActivity, classroomId, editMode } = useOutletContext();
  const { hotspots } = useLiveHotspots(classroomId, "desk");

  return (
    <div className="room-view">
      <div className="room-view__surface desk-surface">
        <div className="desk-surface__notebook" aria-hidden="true" />
        <h2 className="desk-surface__heading">Your Desk</h2>
        <EditableHotspotLayer
          classroomId={classroomId}
          scene="desk"
          hotspots={hotspots}
          editMode={editMode}
          lightTheme
          onOpenActivity={openActivity}
        />
      </div>
    </div>
  );
}
