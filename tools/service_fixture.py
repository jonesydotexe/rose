"""Emit the synthetic ROSE-003 fixture for JavaScript integration checks."""
import registry
from test_registry import Registry

fixture = Registry()
fixture.setUp()
print(registry.encode(fixture.doc))
