import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BraveOSHome } from '@/src/app/BraveOSHome';

describe('BraveOSHome integration & UI verification', () => {
  it('supports theme cycling (dark -> light -> system), workspace switching, lazy widget customizer, lazy settings navigation, and command palette keyboard flow', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<BraveOSHome />);

    await waitFor(() => {
      expect(screen.getByText('BraveOS')).toBeInTheDocument();
    });

    // 1. Dark -> Light -> System theme transitions
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    fireEvent.click(screen.getByLabelText(/Theme: Dark\. Switch theme/i));
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    });

    fireEvent.click(screen.getByLabelText(/Theme: Light\. Switch theme/i));
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme-mode')).toBe('system');
    });

    // 2. Workspace switching (General -> Study)
    fireEvent.click(screen.getByRole('button', { name: 'Study' }));
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Search Wikipedia/i)).toBeInTheDocument();
    });

    // 3. Lazy Widget Customizer open, toggle widget, and close
    fireEvent.click(screen.getByLabelText('Customize widgets'));
    await waitFor(() => {
      expect(screen.getByText('Customize Widgets')).toBeInTheDocument();
    });

    const notesSwitch = screen.getByRole('switch', { name: 'Toggle Quick Notes' });
    fireEvent.click(notesSwitch);
    await waitFor(() => {
      expect(screen.queryByLabelText('Workspace quick notes')).not.toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    // 4. Lazy Settings navigation & reduced motion preference
    fireEvent.click(screen.getByLabelText('Open settings'));
    await waitFor(() => {
      expect(screen.getByText('BraveOS Settings')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Appearance/i }));
    const motionSelect = screen.getByDisplayValue('Follow OS');
    fireEvent.change(motionSelect, { target: { value: 'reduce' } });
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-motion')).toBe('reduce');
    });

    fireEvent.click(screen.getByLabelText('Close modal'));
    await waitFor(() => {
      expect(screen.queryByText('BraveOS Settings')).not.toBeInTheDocument();
    });

    // 5. Command Palette keyboard shortcut Ctrl+K open & Escape close
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.getByLabelText('Command palette search')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByLabelText('Command palette search'), { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByLabelText('Command palette search')).not.toBeInTheDocument();
    });

    expect(consoleErrorSpy).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
});
