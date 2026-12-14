from dataclasses import dataclass


@dataclass(frozen=True)
class TextChunk:
    chunk_index: int
    page_number: int | None
    content: str


def chunk_pages(pages: list[tuple[int | None, str]], max_characters: int = 3000, overlap_characters: int = 250) -> list[TextChunk]:
    if max_characters < 1 or overlap_characters < 0 or overlap_characters >= max_characters:
        raise ValueError("Invalid chunk size or overlap.")

    chunks: list[TextChunk] = []
    for page_number, raw_text in pages:
        text = raw_text.replace("\r\n", "\n").replace("\r", "\n").replace("\x00", "").strip()
        start = 0
        while start < len(text):
            end = min(start + max_characters, len(text))
            if end < len(text):
                floor = start + int(max_characters * 0.65)
                boundaries = [text.rfind(sep, start, end) for sep in ("\n\n", "\n", ". ", "? ", "! ", " ")]
                boundary = max(boundaries)
                if boundary >= floor:
                    end = boundary + (2 if text[boundary : boundary + 2] in {"\n\n", ". ", "? ", "! "} else 1)
            passage = text[start:end].strip()
            if passage:
                chunks.append(TextChunk(len(chunks), page_number, passage))
            if end >= len(text):
                break
            start = max(start + 1, end - overlap_characters)
    return chunks
