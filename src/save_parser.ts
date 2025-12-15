


export interface SaveData {
    caught: Set<number>;
    seen: Set<number>;
}

export class SaveParser {
    private buffer: ArrayBuffer;
    private view: DataView;

    // Constants based on Reverse Engineering
    // Pokedex Flags start at offset 0x4 (immediately at start of Save Slot 1)
    // Size is NUM_SPECIES which is 205.
    private static readonly SAVE_OFFSET = 0x4;
    private static readonly POKEDEX_SIZE = 205;

    // Values derived from community docs / pret
    // 0 = Unseen, 1 = Seen, 4 = Caught
    // Note: The logic might be bitwise or just > 1. 
    // Usually 0=None, 1=Seen, 2=?, 3=?, 4=Caught.
    // We'll treat >= 1 as Seen and >= 4 as Caught for safety.

    constructor(buffer: ArrayBuffer) {
        this.buffer = buffer;
        this.view = new DataView(buffer);
    }

    parse(): SaveData {
        const caught = new Set<number>();
        const seen = new Set<number>();

        console.log("Parsing Save File. Size:", this.buffer.byteLength);

        // Basic validation
        if (this.buffer.byteLength < (SaveParser.SAVE_OFFSET + SaveParser.POKEDEX_SIZE)) {
            console.error("File too small to be a valid save.");
            return { caught, seen };
        }

        for (let i = 0; i < SaveParser.POKEDEX_SIZE; i++) {
            const speciesIndex = i; // 0-based index matches our PokedexDB internalId

            // Read byte at 0x4 + i
            const flag = this.view.getUint8(SaveParser.SAVE_OFFSET + i);

            if (flag >= 1) {
                seen.add(speciesIndex);
            }
            if (flag >= 4) {
                caught.add(speciesIndex);
            }
        }

        console.log(`Parsed Parsing Results: Seen ${seen.size}, Caught ${caught.size}`);
        return { caught, seen };
    }

    /**
     * Generates random save data for demonstration purposes.
     */
    static generateMockData(totalPokemon: number): SaveData {
        const caught = new Set<number>();
        const seen = new Set<number>();

        for (let i = 0; i < totalPokemon; i++) {
            if (Math.random() > 0.6) {
                seen.add(i);
                if (Math.random() > 0.4) {
                    caught.add(i);
                }
            }
        }
        return { caught, seen };
    }
}
