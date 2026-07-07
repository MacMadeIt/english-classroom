import { useOutletContext } from "react-router-dom";
import EditableHotspotLayer from "../../components/EditableHotspotLayer";
import { useLiveHotspots } from "../../hooks/useLiveHotspots";
import "./SideWallScene.css";

export default function RightWallScene() {
  const { openActivity, classroomId, editMode } = useOutletContext();
  const { hotspots } = useLiveHotspots(classroomId, "right");

  return (
    <div className="room-view">
      <div className="room-view__surface side-wall-surface side-wall-surface--right">
        <EditableHotspotLayer
          classroomId={classroomId}
          scene="right"
          hotspots={hotspots}
          editMode={editMode}
          onOpenActivity={openActivity}
        />
      </div>
    </div>
  );
}
