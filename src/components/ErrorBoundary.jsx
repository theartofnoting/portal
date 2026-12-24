import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || ''
    };
  }

  componentDidCatch(error) {
    if (typeof this.props.onError === 'function') {
      this.props.onError(error);
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isVi = (this.props.lang || 'vi') === 'vi';
    return (
      <div className="container error-boundary-wrap" role="alert">
        <div className="panel error-boundary-card">
          <div className="box-kicker tone-rust">
            {isVi ? 'Sự cố hiển thị giao diện' : 'Display Recovery'}
          </div>
          <h2 className="error-boundary-title">
            {isVi
              ? 'Cổng thông tin gặp lỗi hiển thị tạm thời'
              : 'The portal encountered a temporary rendering issue'}
          </h2>
          <p className="disclaimer-note">
            {isVi
              ? 'Dữ liệu gốc vẫn an toàn trên thiết bị. Vui lòng tải lại trang để tiếp tục tra cứu.'
              : 'Source records remain intact. Please reload the page to continue.'}
          </p>
          {this.state.errorMessage && (
            <p className="disclaimer-note error-boundary-detail">
              {this.state.errorMessage}
            </p>
          )}
          <div className="btn-row error-boundary-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={this.handleReload}>
              {isVi ? 'Tải lại trang' : 'Reload Page'}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
