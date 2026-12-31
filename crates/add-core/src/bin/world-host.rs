//! One isolated transaction. Only the local HTTP host can supply a prior save.
use add_core::simulation::campaign::guild::{Request, resolve};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let message: Request = serde_json::from_reader(std::io::stdin().lock())?;
    serde_json::to_writer(std::io::stdout().lock(), &resolve(message)?)?;
    Ok(())
}
