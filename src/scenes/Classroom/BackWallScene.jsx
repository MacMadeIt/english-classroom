import { useOutletContext } from "react-router-dom";
import EditableHotspotLayer from "../../components/EditableHotspotLayer";
import ComputerHotspot from "../../components/ComputerHotspot";
import { useLiveHotspots } from "../../hooks/useLiveHotspots";
import { useClassroomDoc } from "../../hooks/useClassroomDoc";
import "./SideWallScene.css";

export default function BackWallScene() {
  const { openActivity, classroomId, editMode } = useOutletContext();
  const { hotspots } = useLiveHotspots(classroomId, "back");
  const { classroom, toggleHiddenStaticHotspot } = useClassroomDoc(classroomId);

  const computerHidden = (classroom?.hiddenStaticHotspots || []).includes("computer");

  return (
    <div className="room-view">
      <div className="room-view__surface side-wall-surface side-wall-surface--back">
        {/* Fixed platform content - not teacher-editable (except hiding it
            entirely, and site-admin repositioning), always present otherwise */}
        {!computerHidden && <ComputerHotspot editMode={editMode} onOpenActivity={openActivity} />}

        <EditableHotspotLayer
          classroomId={classroomId}
          scene="back"
          hotspots={hotspots}
          editMode={editMode}
          onOpenActivity={openActivity}
        />

        {editMode && (
          <div className="static-hotspot-toggle" data-hotspot-ui>
            <label>
              <input
                type="checkbox"
                checked={!computerHidden}
                onChange={() => toggleHiddenStaticHotspot("computer")}
              />
              Show Computer hotspot
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
