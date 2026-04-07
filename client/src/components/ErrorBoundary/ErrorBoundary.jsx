import React from 'react'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unknown error' }
  }

  componentDidCatch(error) {
    console.error('Client runtime error:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '24px', fontFamily: 'Outfit, sans-serif' }}>
          <h2>Something went wrong</h2>
          <p>{this.state.message}</p>
          <p>Please refresh once. If it continues, share this message.</p>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
