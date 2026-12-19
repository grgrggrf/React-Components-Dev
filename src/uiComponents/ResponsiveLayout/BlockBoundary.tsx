import { Component, type ReactNode } from "react";
import styles from "./LandingPage.module.css";

export class BlockBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false, attempts: 0 };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className={styles.status}>
        此区块加载失败，其他内容仍可使用。
        <button
          type="button"
          onClick={() => this.setState({ failed: false, attempts: this.state.attempts + 1 })}
        >
          重试区块
        </button>
        {this.state.attempts > 0 && <span>若资源已更新，请保存其他内容后刷新页面。</span>}
      </div>
    );
  }
}
