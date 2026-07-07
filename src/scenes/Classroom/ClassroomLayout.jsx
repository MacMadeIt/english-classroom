import { useCallback, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import TopBar from "../../components/TopBar";
import NavArrow from "../../components/NavArrow";
import Modal from "../../components/Modal";
import { useAuth } from "../../context/AuthContext";
import { wallOrder } from "../../data/classroomContent";
import { COMPUTER_ACTIVITIES } from "../../components/ComputerHotspot";
import MatchingPairsPlayer from "../../components/games/MatchingPairsPlayer";
import "./Classroom.css";

const ROUTE_BY_SCENE = {
  front: "/classroom",
  right: "/classroom/right",
  back: "/classroom/back",
  left: "/classroom/left",
  desk: "/classroom/desk",
};

function sceneFromPath(pathname) {
  if (pathname.startsWith("/classroom/right")) return "right";
  if (pathname.startsWith("/classroom/back")) return "back";
  if (pathname.startsWith("/classroom/left")) return "left";
  if (pathname.startsWith("/classroom/desk")) return "desk";
  return "front";
}

const SWIPE_THRESHOLD = 50;

// One layout hosts all five "views" of the classroom: the four walls,
// navigated as a loop (turning right enough times brings you back to the
// front), plus the desk, reached by looking down from the front wall.
// The shell — top bar, arrows, transition — stays mounted so nothing
// flashes between scenes. Swiping works the same as tapping the arrows.
export default function ClassroomLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, activeClassroomId } = useAuth();
  const currentScene = sceneFromPath(location.pathname);
  const currentWallIndex = wallOrder.indexOf(currentScene);

  const [direction, setDirection] = useState("none");
  const [activity, setActivity] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const touchStart = useRef(null);

  const canEdit = user?.role === "teacher" && Boolean(activeClassroomId);

  const goTo = useCallback(
    (nextDirection) => {
      if (nextDirection === "down") {
        if (currentScene !== "front") return;
        setDirection("down");
        navigate(ROUTE_BY_SCENE.desk);
        return;
      }
      if (nextDirection === "up") {
        if (currentScene !== "desk") return;
        setDirection("up");
        navigate(ROUTE_BY_SCENE.front);
        return;
      }
      // Left/right cycles through the wall loop; not applicable from the desk.
      if (currentScene === "desk") return;
      const step = nextDirection === "right" ? 1 : -1;
      const nextIndex =
        (currentWallIndex + step + wallOrder.length) % wallOrder.length;
      setDirection(nextDirection);
      navigate(ROUTE_BY_SCENE[wallOrder[nextIndex]]);
    },
    [currentScene, currentWallIndex, navigate]
  );

  function handleTouchStart(e) {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  }

  function handleTouchEnd(e) {
    if (!touchStart.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    touchStart.current = null;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      goTo(dx < 0 ? "right" : "left");
    } else {
      goTo(dy < 0 ? "down" : "up");
    }
  }

  return (
    <div className="classroom-shell">
      <TopBar
        rightExtra={
          canEdit && (
            <button
              type="button"
              className={`classroom-edit-toggle tap-target${editMode ? " classroom-edit-toggle--on" : ""}`}
              onClick={() => setEditMode((v) => !v)}
            >
              {editMode ? "Done editing" : "Edit classroom"}
            </button>
          )
        }
      />

      {user?.role === "teacher" && !activeClassroomId && (
        <button
          type="button"
          className="classroom-no-class-banner"
          onClick={() => navigate("/teacher/classes")}
        >
          Pick a class to edit it →
        </button>
      )}

      {currentScene !== "desk" && (
        <>
          <NavArrow direction="left" label="Look left" onClick={() => goTo("left")} />
          <NavArrow direction="right" label="Look right" onClick={() => goTo("right")} />
        </>
      )}
      {currentScene === "front" && (
        <NavArrow direction="down" label="Look down at your desk" onClick={() => goTo("down")} />
      )}
      {currentScene === "desk" && (
        <NavArrow direction="up" label="Look up at the class" onClick={() => goTo("up")} />
      )}

      <div
        key={location.pathname}
        className={`classroom-scene classroom-scene--enter-from-${direction}`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <Outlet
          context={{
            openActivity: setActivity,
            classroomId: activeClassroomId,
            editMode: canEdit && editMode,
          }}
        />
      </div>

      {activity && (
        <Modal title={activity.title} onClose={() => setActivity(null)}>
          {activity.description && <p>{activity.description}</p>}
          {activity.kind === "game" && activity.gameId && (
            <MatchingPairsPlayer gameId={activity.gameId} />
          )}
          {activity.kind === "game" && !activity.gameId && (
            <p className="classroom-scene__placeholder-note">
              No game has been attached to this yet — edit it in Edit Mode
              to choose one from the game library.
            </p>
          )}
          {activity.kind === "computer" && (
            <ul className="classroom-scene__computer-list">
              {COMPUTER_ACTIVITIES.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong> — {item.description}
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </div>
  );
}
