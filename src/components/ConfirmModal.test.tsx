import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConfirmModal } from './ConfirmModal';

describe('ConfirmModal', () => {
  const defaultProps = {
    isOpen: true,
    title: 'Test Title',
    message: 'Test message',
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  };

  describe('rendering', () => {
    it('should not render when isOpen is false', () => {
      render(<ConfirmModal {...defaultProps} isOpen={false} />);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should render when isOpen is true', () => {
      render(<ConfirmModal {...defaultProps} />);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('should display title and message', () => {
      render(<ConfirmModal {...defaultProps} />);

      expect(screen.getByText('Test Title')).toBeInTheDocument();
      expect(screen.getByText('Test message')).toBeInTheDocument();
    });

    it('should display default button texts', () => {
      render(<ConfirmModal {...defaultProps} />);

      expect(screen.getByText('Confirmer')).toBeInTheDocument();
      expect(screen.getByText('Annuler')).toBeInTheDocument();
    });

    it('should display custom button texts', () => {
      render(
        <ConfirmModal
          {...defaultProps}
          confirmText="Delete"
          cancelText="Keep"
        />
      );

      expect(screen.getByText('Delete')).toBeInTheDocument();
      expect(screen.getByText('Keep')).toBeInTheDocument();
    });
  });

  describe('interactions', () => {
    it('should call onConfirm when confirm button is clicked', () => {
      const onConfirm = vi.fn();
      render(<ConfirmModal {...defaultProps} onConfirm={onConfirm} />);

      fireEvent.click(screen.getByText('Confirmer'));

      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('should call onCancel when cancel button is clicked', () => {
      const onCancel = vi.fn();
      render(<ConfirmModal {...defaultProps} onCancel={onCancel} />);

      fireEvent.click(screen.getByText('Annuler'));

      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('should call onCancel when clicking overlay', () => {
      const onCancel = vi.fn();
      render(<ConfirmModal {...defaultProps} onCancel={onCancel} />);

      fireEvent.click(screen.getByRole('dialog'));

      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('should not call onCancel when clicking modal content', () => {
      const onCancel = vi.fn();
      render(<ConfirmModal {...defaultProps} onCancel={onCancel} />);

      // Click on the title (inside modal content)
      fireEvent.click(screen.getByText('Test Title'));

      expect(onCancel).not.toHaveBeenCalled();
    });
  });

  describe('variants', () => {
    it('should apply danger variant styles', () => {
      render(<ConfirmModal {...defaultProps} variant="danger" />);

      const confirmButton = screen.getByText('Confirmer');
      expect(confirmButton.className).toContain('bg-red-600');
    });

    it('should apply warning variant styles by default', () => {
      render(<ConfirmModal {...defaultProps} />);

      const confirmButton = screen.getByText('Confirmer');
      expect(confirmButton.className).toContain('bg-amber-600');
    });

    it('should apply info variant styles', () => {
      render(<ConfirmModal {...defaultProps} variant="info" />);

      const confirmButton = screen.getByText('Confirmer');
      expect(confirmButton.className).toContain('bg-blue-600');
    });
  });

  describe('accessibility', () => {
    it('should have role="dialog"', () => {
      render(<ConfirmModal {...defaultProps} />);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('should have aria-modal="true"', () => {
      render(<ConfirmModal {...defaultProps} />);

      expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    });

    it('should have aria-labelledby pointing to title', () => {
      render(<ConfirmModal {...defaultProps} />);

      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-labelledby', 'confirm-title');
      expect(screen.getByText('Test Title')).toHaveAttribute('id', 'confirm-title');
    });
  });
});
