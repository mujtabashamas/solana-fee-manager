use anchor_lang::prelude::*;

/// An event emitted when the pause state of the program is updated.
#[event]
pub struct PauseEvent {
    /// The new pause state of the program. `true` if paused, `false` otherwise.
    pub paused: bool,
}
