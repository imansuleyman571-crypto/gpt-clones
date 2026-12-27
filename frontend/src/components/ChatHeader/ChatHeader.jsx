import { ChevronDown, PanelLeft } from "lucide-react";
import styles from "./ChatHeader.module.css";

export default function ChatHeader({ isSidebarOpen, onToggleSidebar }) {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        {!isSidebarOpen && (
          <button
            type="button"
            className={styles.menuBtn}
            onClick={onToggleSidebar}
            aria-label="Open sidebar"
          >
            <PanelLeft size={20} />
          </button>
        )}
        <div className={styles.title}>
          <span>ChatGPT</span>
          <ChevronDown size={16} />
        </div>
      </div>
      <div className={styles.right}>
        <div className={styles.avatar}>IT</div>
      </div>
    </header>
  );
}
