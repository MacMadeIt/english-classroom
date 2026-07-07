import { useOutletContext } from "react-router-dom";
import EditableHotspotLayer from "../../components/EditableHotspotLayer";
import ComputerHotspot from "../../components/ComputerHotspot";
import { useLiveHotspots } from "../../hooks/useLiveHotspots";
import "./SideWallScene.css";

export default function BackWallScene() {
  const { openActivity, classroomId, editMode } = useOutletContext();
  const { hotspots } = useLiveHotspots(classroomId, "back");

  return (
    <div className="room-view">
      <div className="room-view__surface side-wall-surface side-wall-surface--back">
        {/* Fixed platform content - not teacher-editable, always present */}
        <ComputerHotspot onOpenActivity={openActivity} />

        <EditableHotspotLayer
          classroomId={classroomId}
          scene="back"
          hotspots={hotspots}
          editMode={editMode}
          onOpenActivity={openActivity}
        />
      </div>
    </div>
  );
}
