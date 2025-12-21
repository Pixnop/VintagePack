import { describe, it, expect, beforeEach } from 'vitest';
import { useModpackStore } from './modpackStore';
import { createModpackMod, createModpack, resetIdCounter } from '../test/factories';

describe('modpackStore', () => {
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

  describe('initial state', () => {
    it('should have default values', () => {
      const state = useModpackStore.getState();

      expect(state.name).toBe('Mon Modpack');
      expect(state.description).toBe('');
      expect(state.gameVersion).toBe('');
      expect(state.mods).toEqual([]);
    });
  });

  describe('setters', () => {
    it('should update name', () => {
      useModpackStore.getState().setName('New Name');
      expect(useModpackStore.getState().name).toBe('New Name');
    });

    it('should update description', () => {
      useModpackStore.getState().setDescription('Test description');
      expect(useModpackStore.getState().description).toBe('Test description');
    });

    it('should update gameVersion', () => {
      useModpackStore.getState().setGameVersion('1.20.0');
      expect(useModpackStore.getState().gameVersion).toBe('1.20.0');
    });
  });

  describe('addMod', () => {
    it('should add a mod to the list', () => {
      const mod = createModpackMod({ modidstr: 'test-mod' });

      useModpackStore.getState().addMod(mod);

      expect(useModpackStore.getState().mods).toHaveLength(1);
      expect(useModpackStore.getState().mods[0].modidstr).toBe('test-mod');
    });

    it('should not add duplicate mods', () => {
      const mod = createModpackMod({ modidstr: 'test-mod' });

      useModpackStore.getState().addMod(mod);
      useModpackStore.getState().addMod(mod);

      expect(useModpackStore.getState().mods).toHaveLength(1);
    });

    it('should add multiple different mods', () => {
      const mod1 = createModpackMod({ modidstr: 'mod-1' });
      const mod2 = createModpackMod({ modidstr: 'mod-2' });

      useModpackStore.getState().addMod(mod1);
      useModpackStore.getState().addMod(mod2);

      expect(useModpackStore.getState().mods).toHaveLength(2);
    });
  });

  describe('removeMod', () => {
    it('should remove a mod from the list', () => {
      const mod = createModpackMod({ modidstr: 'test-mod' });
      useModpackStore.setState({ mods: [mod] });

      useModpackStore.getState().removeMod('test-mod');

      expect(useModpackStore.getState().mods).toHaveLength(0);
    });

    it('should not affect other mods when removing', () => {
      const mod1 = createModpackMod({ modidstr: 'mod-1' });
      const mod2 = createModpackMod({ modidstr: 'mod-2' });
      useModpackStore.setState({ mods: [mod1, mod2] });

      useModpackStore.getState().removeMod('mod-1');

      expect(useModpackStore.getState().mods).toHaveLength(1);
      expect(useModpackStore.getState().mods[0].modidstr).toBe('mod-2');
    });

    it('should handle removing non-existent mod gracefully', () => {
      const mod = createModpackMod({ modidstr: 'test-mod' });
      useModpackStore.setState({ mods: [mod] });

      useModpackStore.getState().removeMod('non-existent');

      expect(useModpackStore.getState().mods).toHaveLength(1);
    });
  });

  describe('updateModVersion', () => {
    it('should update mod version, fileid, and filename', () => {
      const mod = createModpackMod({
        modidstr: 'test-mod',
        version: '1.0.0',
        fileid: 100,
        filename: 'old.zip',
      });
      useModpackStore.setState({ mods: [mod] });

      useModpackStore.getState().updateModVersion('test-mod', '2.0.0', 200, 'new.zip');

      const updatedMod = useModpackStore.getState().mods[0];
      expect(updatedMod.version).toBe('2.0.0');
      expect(updatedMod.fileid).toBe(200);
      expect(updatedMod.filename).toBe('new.zip');
    });

    it('should not affect other mods', () => {
      const mod1 = createModpackMod({ modidstr: 'mod-1', version: '1.0.0' });
      const mod2 = createModpackMod({ modidstr: 'mod-2', version: '1.0.0' });
      useModpackStore.setState({ mods: [mod1, mod2] });

      useModpackStore.getState().updateModVersion('mod-1', '2.0.0', 200, 'new.zip');

      expect(useModpackStore.getState().mods[1].version).toBe('1.0.0');
    });
  });

  describe('clearMods', () => {
    it('should remove all mods', () => {
      const mods = [
        createModpackMod({ modidstr: 'mod-1' }),
        createModpackMod({ modidstr: 'mod-2' }),
      ];
      useModpackStore.setState({ mods });

      useModpackStore.getState().clearMods();

      expect(useModpackStore.getState().mods).toHaveLength(0);
    });

    it('should preserve other state when clearing mods', () => {
      useModpackStore.setState({
        name: 'Test Pack',
        description: 'Test',
        mods: [createModpackMod()],
      });

      useModpackStore.getState().clearMods();

      expect(useModpackStore.getState().name).toBe('Test Pack');
      expect(useModpackStore.getState().description).toBe('Test');
    });
  });

  describe('hasMod', () => {
    it('should return true if mod exists', () => {
      const mod = createModpackMod({ modidstr: 'test-mod' });
      useModpackStore.setState({ mods: [mod] });

      expect(useModpackStore.getState().hasMod('test-mod')).toBe(true);
    });

    it('should return false if mod does not exist', () => {
      expect(useModpackStore.getState().hasMod('non-existent')).toBe(false);
    });
  });

  describe('exportModpack', () => {
    it('should export current state as Modpack', () => {
      const mod = createModpackMod({ modidstr: 'test-mod' });
      useModpackStore.setState({
        name: 'Export Test',
        description: 'Test Description',
        gameVersion: '1.20.0',
        mods: [mod],
      });

      const exported = useModpackStore.getState().exportModpack();

      expect(exported.name).toBe('Export Test');
      expect(exported.description).toBe('Test Description');
      expect(exported.gameVersion).toBe('1.20.0');
      expect(exported.mods).toHaveLength(1);
      expect(exported.created).toBeDefined();
    });
  });

  describe('importModpack', () => {
    it('should import modpack and update state', () => {
      const modpack = createModpack({
        name: 'Imported Pack',
        description: 'Imported Description',
        gameVersion: '1.19.0',
      });

      useModpackStore.getState().importModpack(modpack);

      const state = useModpackStore.getState();
      expect(state.name).toBe('Imported Pack');
      expect(state.description).toBe('Imported Description');
      expect(state.gameVersion).toBe('1.19.0');
      expect(state.mods).toHaveLength(1);
    });

    it('should replace existing mods on import', () => {
      useModpackStore.setState({
        mods: [createModpackMod({ modidstr: 'old-mod' })],
      });

      const modpack = createModpack({
        mods: [createModpackMod({ modidstr: 'new-mod' })],
      });

      useModpackStore.getState().importModpack(modpack);

      expect(useModpackStore.getState().mods).toHaveLength(1);
      expect(useModpackStore.getState().mods[0].modidstr).toBe('new-mod');
    });
  });
});
