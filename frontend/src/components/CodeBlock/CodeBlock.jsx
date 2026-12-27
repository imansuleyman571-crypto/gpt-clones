import { useState, useMemo } from "react";
import { Copy, Check } from "lucide-react";
import hljs from "highlight.js";
import "highlight.js/styles/github.css";
import styles from "./CodeBlock.module.css";

export default function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);

  const normalizedLang = (language || "").toLowerCase();
  const displayLang = normalizedLang || "text";

  const highlightedHtml = useMemo(() => {
    try {
      if (normalizedLang && hljs.getLanguage(normalizedLang)) {
        return hljs.highlight(code, {
          language: normalizedLang,
          ignoreIllegals: true,
        }).value;
      }
      return hljs.highlightAuto(code).value;
    } catch {
      return code
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }
  }, [code, normalizedLang]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy code:", err);
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <span className={styles.language}>{displayLang}</span>
        <button
          type="button"
          className={styles.copyBtn}
          onClick={handleCopy}
          aria-label={copied ? "Copied!" : "Copy code"}
        >
          {copied ? (
            <>
              <Check size={14} className={styles.checkIcon} />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy size={14} />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <pre className={styles.pre}>
        <code
          className={`hljs ${styles.code}`}
          dangerouslySetInnerHTML={{ __html: highlightedHtml }}
        />
      </pre>
    </div>
  );
}
