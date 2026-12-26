from collections.abc import Callable
from pathlib import Path

import pytest


@pytest.fixture
def library(tmp_path: Path,
            monkeypatch: pytest.MonkeyPatch) -> Callable[..., Path]:
    """Creates the files, each holding its own path, in a temporary current
    directory."""
    monkeypatch.chdir(tmp_path)

    def create(*paths: str) -> Path:
        for path in paths:
            file = tmp_path / path
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text(path, encoding='utf-8')
        return tmp_path

    return create


@pytest.fixture
def tree(tmp_path: Path) -> Callable[[], dict[str, str]]:
    """Reads the files back as `{path: path it was created at}`."""
    def read() -> dict[str, str]:
        return {
            file.relative_to(tmp_path).as_posix():
                file.read_text(encoding='utf-8')
            for file in tmp_path.rglob('*')
            if file.is_file() and file.suffix != '.tsv'}

    return read
