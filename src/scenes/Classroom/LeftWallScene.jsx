import { useOutletContext } from "react-router-dom";
import EditableHotspotLayer from "../../components/EditableHotspotLayer";
import { useLiveHotspots } from "../../hooks/useLiveHotspots";
import "./SideWallScene.css";

export default function LeftWallScene() {
  const { openActivity, classroomId, editMode } = useOutletContext();
  const { hotspots } = useLiveHotspots(classroomId, "left");

  return (
    <div className="room-view">
      <div className="room-view__surface side-wall-surface side-wall-surface--left">
        <EditableHotspotLayer
          classroomId={classroomId}
          scene="left"
          hotspots={hotspots}
          editMode={editMode}
          onOpenActivity={openActivity}
        />
      </div>
    </div>
  );
}
