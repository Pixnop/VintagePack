import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useModpack } from './useModpack';
import { useModpackStore } from '../store/modpackStore';
import { ToastProvider } from '../contexts/ToastContext';
import { createModpackMod, resetIdCounter } from '../test/factories';
import type { ReactNode } from 'react';

// Wrapper with ToastProvider
function Wrapper({ children }: { children: ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}

describe('useModpack', () => {
  beforeEach(() => {
    // Reset store state before each test
    useModpackStore.setState({
      name: 'Mon Modpack',
      description: '',
      gameVersion: '',
      mods: [],
    });
    resetIdCounter();
  });

  describe('addMod', () => {
    it('should add mod to store', () => {
      const { result } = renderHook(() => useModpack(), { wrapper: Wrapper });
      const mod = createModpackMod({ modidstr: 'test-mod', name: 'Test Mod' });

      act(() => {
        result.current.addMod(mod);
      });

      expect(useModpackStore.getState().mods).toHaveLength(1);
      expect(useModpackStore.getState().mods[0].modidstr).toBe('test-mod');
    });

    it('should not add duplicate mod', () => {
      const { result } = renderHook(() => useModpack(), { wrapper: Wrapper });
      const mod = createModpackMod({ modidstr: 'test-mod' });

      act(() => {
        result.current.addMod(mod);
        result.current.addMod(mod);
      });

      expect(useModpackStore.getState().mods).toHaveLength(1);
    });
  });

  describe('removeMod', () => {
    it('should remove mod from store', () => {
      const mod = createModpackMod({ modidstr: 'test-mod', name: 'Test Mod' });
      useModpackStore.setState({ mods: [mod] });

      const { result } = renderHook(() => useModpack(), { wrapper: Wrapper });

      act(() => {
        result.current.removeMod('test-mod');
      });

      expect(useModpackStore.getState().mods).toHaveLength(0);
    });
  });

  describe('updateModVersion', () => {
    it('should update mod version in store', () => {
      const mod = createModpackMod({
        modidstr: 'test-mod',
        name: 'Test Mod',
        version: '1.0.0',
        fileid: 100,
        filename: 'old.zip',
      });
      useModpackStore.setState({ mods: [mod] });

      const { result } = renderHook(() => useModpack(), { wrapper: Wrapper });

      act(() => {
        result.current.updateModVersion('test-mod', '2.0.0', 200, 'new.zip');
      });

      const updatedMod = useModpackStore.getState().mods[0];
      expect(updatedMod.version).toBe('2.0.0');
      expect(updatedMod.fileid).toBe(200);
      expect(updatedMod.filename).toBe('new.zip');
    });
  });

  describe('hasMod', () => {
    it('should return true when mod exists', () => {
      const mod = createModpackMod({ modidstr: 'test-mod' });
      useModpackStore.setState({ mods: [mod] });

      const { result } = renderHook(() => useModpack(), { wrapper: Wrapper });

      expect(result.current.hasMod('test-mod')).toBe(true);
    });

    it('should return false when mod does not exist', () => {
      const { result } = renderHook(() => useModpack(), { wrapper: Wrapper });

      expect(result.current.hasMod('non-existent')).toBe(false);
    });
  });

  describe('mods accessor', () => {
    it('should return current mods', () => {
      const mod = createModpackMod({ modidstr: 'test-mod' });
      useModpackStore.setState({ mods: [mod] });

      const { result } = renderHook(() => useModpack(), { wrapper: Wrapper });

      expect(result.current.mods).toHaveLength(1);
    });
  });
});
