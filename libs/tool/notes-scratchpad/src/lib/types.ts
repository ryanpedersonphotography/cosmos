export interface NotesScratchpadParams {
  /**
   * Initial text for a fresh panel instance. Per-instance persisted state
   * via useVersionedStorage takes precedence over this once the user has
   * typed anything.
   */
  initialText?: string;

  /**
   * Per-panel-instance id. Provided by the host when the panel is created.
   * Used as the useVersionedStorage key suffix so two scratchpad instances
   * don't stomp each other.
   */
  instanceId: string;
}
