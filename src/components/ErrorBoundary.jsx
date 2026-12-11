import { Component } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-10 max-w-lg rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-950">
          <AlertTriangle className="mx-auto h-10 w-10 text-rose-600" />
          <h2 className="mt-3 text-xl font-extrabold">Terjadi Gangguan Tampilan</h2>
          <p className="mt-1 text-sm text-rose-800">{this.state.error?.message || 'Silakan muat ulang halaman.'}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-700 px-4 py-2 text-sm font-bold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Muat Ulang Halaman</span>
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
