import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <div className="block">
          <h2>Что-то пошло не так</h2>
          <p className="error">{String(this.state.error.message || this.state.error)}</p>
          <a href="/">На главную</a>
        </div>
      )
    }
    return this.props.children
  }
}
