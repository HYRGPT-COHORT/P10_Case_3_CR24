// Styled confirmation modal for deleting projects.
import React from "react";

export default function DeleteConfirmModal({ show, projectName, onConfirm, onCancel, isLoading }) {
  if (!show) return null;

  return (
    <div
      className="modal fade show"
      style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
      tabIndex="-1"
      role="dialog"
    >
      <div className="modal-dialog modal-dialog-centered" role="document">
        <div className="modal-content border-0 shadow-lg">
          {/* Header */}
          <div className="modal-header bg-danger text-white border-0">
            <h5 className="modal-title fw-bold">
              <i className="bi bi-exclamation-triangle me-2" />
              Delete Project
            </h5>
          </div>

          {/* Body */}
          <div className="modal-body py-4">
            <div className="mb-3 text-center">
              <div className="display-1 text-danger mb-3" style={{ fontSize: "3.5rem" }}>
                <i className="bi bi-trash" />
              </div>
              <h6 className="fw-bold text-dark mb-2">Are you sure?</h6>
              <p className="text-muted mb-0">
                You are about to delete the project <strong>"{projectName}"</strong>
              </p>
            </div>

            <div className="alert alert-warning mb-0" role="alert">
              <i className="bi bi-info-circle me-2" />
              <strong>Warning:</strong> All issues under this project will be deleted first. This
              action <strong>cannot be undone</strong>.
            </div>
          </div>

          {/* Footer */}
          <div className="modal-footer border-top-0 gap-2 pt-2">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={onConfirm}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                  Deleting...
                </>
              ) : (
                <>
                  <i className="bi bi-trash me-2" />
                  Delete Project
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
