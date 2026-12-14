import unittest

from app.rag import chunk_pages


class ChunkPagesTests(unittest.TestCase):
    def test_chunks_respect_size_and_preserve_page_labels(self) -> None:
        first_page = " ".join(f"finding-{index} supports the reported result." for index in range(90))
        chunks = chunk_pages([(1, first_page), (2, "The second page states a limitation.")], 180, 24)

        self.assertGreater(len(chunks), 2)
        self.assertTrue(all(len(chunk.content) <= 180 for chunk in chunks))
        self.assertTrue(all(chunk.page_number in {1, 2} for chunk in chunks))
        self.assertTrue(any(chunk.page_number == 2 for chunk in chunks))

    def test_blank_pages_are_skipped_and_page_boundaries_are_not_merged(self) -> None:
        chunks = chunk_pages([(1, "   "), (2, "A separate page.")], 100, 10)
        self.assertEqual(len(chunks), 1)
        self.assertEqual(chunks[0].page_number, 2)

    def test_invalid_overlap_is_rejected(self) -> None:
        with self.assertRaises(ValueError):
            chunk_pages([(1, "text")], 10, 10)


if __name__ == "__main__":
    unittest.main()
