import { User, Bot } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import CodeBlock from "../CodeBlock/CodeBlock";
import styles from "./ChatMessage.module.css";

const markdownComponents = {
  pre({ children }) {
    const codeElement = Array.isArray(children) ? children[0] : children;
    if (codeElement && codeElement.props) {
      const className = codeElement.props.className || "";
      const match = /language-([^\s]+)/.exec(className);
      const language = match ? match[1] : "";
      const rawCode = String(codeElement.props.children ?? "").replace(
        /\n$/,
        ""
      );
      return <CodeBlock language={language} code={rawCode} />;
    }
    return <pre>{children}</pre>;
  },
};

export default function ChatMessage({ role, content }) {
  return (
    <div className={`${styles.message} ${styles[role]}`}>
      <div className={`${styles.avatar} ${styles[role]}`}>
        {role === "user" ? (
          <User size={16} color="white" />
        ) : (
          <Bot size={16} color="white" />
        )}
      </div>
      <div className={styles.content}>
        {role === "user" ? (
          content
        ) : (
          <div className={styles.markdownBody}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={markdownComponents}
            >
              {content}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
