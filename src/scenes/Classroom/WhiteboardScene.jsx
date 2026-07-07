import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import EditableHotspotLayer from "../../components/EditableHotspotLayer";
import BoardItemsLayer from "../../components/BoardItemsLayer";
import ZoneEditorOverlay from "../../components/ZoneEditorOverlay";
import { useAuth } from "../../context/AuthContext";
import { useLiveHotspots } from "../../hooks/useLiveHotspots";
import { useLiveBoardItems } from "../../hooks/useLiveBoardItems";
import { useSceneZones } from "../../hooks/useSceneZones";
import "./WhiteboardScene.css";

const SCENE = "front";

export default function WhiteboardScene() {
  const { openActivity, classroomId, editMode } = useOutletContext();
  const { user } = useAuth();
  const { hotspots } = useLiveHotspots(classroomId, SCENE);
  const { items } = useLiveBoardItems(classroomId, SCENE);
  const { zones, saveZones } = useSceneZones(SCENE);
  const [tool, setTool] = useState("hotspot"); // "hotspot" | "board"
  const [zoneEditOpen, setZoneEditOpen] = useState(false);

  return (
    <div className="room-view">
      <div className="room-view__surface whiteboard-surface">
        <BoardItemsLayer
          classroomId={classroomId}
          scene={SCENE}
          items={items}
          zones={zones}
          editMode={editMode && !zoneEditOpen}
          allowCreate={tool === "board"}
        />
        <EditableHotspotLayer
          classroomId={classroomId}
          scene={SCENE}
          hotspots={hotspots}
          editMode={editMode && !zoneEditOpen}
          allowCreate={tool === "hotspot"}
          lightTheme
          onOpenActivity={openActivity}
        />

        {editMode && !zoneEditOpen && (
          <div className="scene-tool-switcher" data-hotspot-ui data-board-item-ui>
            <button
              type="button"
              className={tool === "hotspot" ? "scene-tool-switcher__btn--active" : ""}
              onClick={() => setTool("hotspot")}
            >
              Hotspots
            </button>
            <button
              type="button"
              className={tool === "board" ? "scene-tool-switcher__btn--active" : ""}
              onClick={() => setTool("board")}
            >
              Text / Images
            </button>
            {user?.isSiteAdmin && (
              <button type="button" onClick={() => setZoneEditOpen(true)}>
                Edit board area
              </button>
            )}
          </div>
        )}

        {zoneEditOpen && user?.isSiteAdmin && (
          <ZoneEditorOverlay
            zones={zones}
            onSaveZones={saveZones}
            onClose={() => setZoneEditOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
