<template>
    <Card>
        <Collapsible v-model:open="open">
            <CollapsibleTrigger as-child>
                <button class="trigger">
                    <i class="ri-global-line"></i>
                    <span class="grow">Browser import</span>
                    <span class="hint">khinsider only serves album pages to browsers</span>
                    <i :class="open ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'"></i>
                </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
                <CardContent class="content">
                    <p class="text-muted-foreground">
                        khinsider blocks requests from servers, so KHID lets your browser read the album page.
                        Open an album on downloads.khinsider.com and send it here with the extension or the bookmarklet.
                        The files are still downloaded by the KHID server.
                    </p>

                    <section>
                        <h3>Extension <span class="text-muted-foreground font-normal">(recommended)</span></h3>
                        <p class="text-muted-foreground">Adds a "Send to KHID" button to album pages. Configured for <code>{{ khidOrigin }}</code>.</p>
                        <div class="flex flex-wrap gap-2">
                            <Button as-child variant="outline">
                                <a :href="getExtensionDownloadUrl('chrome')" download><i class="ri-chrome-line"></i>Chrome / Edge</a>
                            </Button>
                            <Button as-child variant="outline">
                                <a :href="getExtensionDownloadUrl('firefox')" download><i class="ri-firefox-line"></i>Firefox</a>
                            </Button>
                        </div>
                        <ul class="steps">
                            <li><b>Chrome / Edge:</b> unzip, open <code>chrome://extensions</code>, turn on Developer mode, click "Load unpacked" and pick the folder.</li>
                            <li><b>Firefox:</b> open <code>about:debugging#/runtime/this-firefox</code>, click "Load Temporary Add-on…" and pick the zip. Firefox removes unsigned add-ons on restart.</li>
                        </ul>
                    </section>

                    <section>
                        <h3>Bookmarklet <span class="text-muted-foreground font-normal">(no install)</span></h3>
                        <p class="text-muted-foreground">Drag this button to your bookmarks bar, then click the bookmark on a khinsider album page.</p>
                        <div>
                            <Button as-child variant="secondary" v-if="bookmarkletHref">
                                <a :href="bookmarkletHref" @click.prevent title="Drag me to your bookmarks bar"><i class="ri-bookmark-line"></i>Send to KHID</a>
                            </Button>
                        </div>
                    </section>

                    <section>
                        <h3>Paste album data</h3>
                        <p class="text-muted-foreground">If KHID couldn't be opened, the bookmarklet shows the album data with a "Copy data" button. Paste it here.</p>
                        <textarea
                            v-model="pastedData"
                            class="paste"
                            placeholder='{"url": "https://downloads.khinsider.com/game-soundtracks/album/…", …}'
                            :disabled="isImporting"
                        ></textarea>
                        <div class="flex items-center gap-2">
                            <Button @click="importPastedData" :disabled="isImporting || pastedData.trim() === ''">Import</Button>
                            <span class="text-destructive text-sm" v-if="errorMessage">{{ errorMessage }}</span>
                        </div>
                    </section>
                </CardContent>
            </CollapsibleContent>
        </Collapsible>
    </Card>
</template>

<script setup>
import {onMounted, ref} from "vue";
import {Card, CardContent} from "@/components/ui/card/index.js";
import {Button} from "@/components/ui/button/index.js";
import {Collapsible, CollapsibleContent, CollapsibleTrigger} from "@/components/ui/collapsible/index.js";
import {getBookmarkletHref, getExtensionDownloadUrl, importAlbum} from "@/lib/browserImport.js";
import {API_BASE_URL} from "../../env.js";

const open = defineModel('open', { type: Boolean, default: false });

const emit = defineEmits([
    'albumImported'
]);

const khidOrigin = API_BASE_URL || window.location.origin;
const bookmarkletHref = ref(null);
const pastedData = ref("");
const isImporting = ref(false);
const errorMessage = ref("");

onMounted(async () => {
    try {
        bookmarkletHref.value = await getBookmarkletHref();
    } catch (err) {
        console.error(err);
    }
});

async function importPastedData() {
    errorMessage.value = "";

    let album;
    try {
        album = JSON.parse(pastedData.value);
    } catch {
        errorMessage.value = "That isn't valid album data (JSON expected).";
        return;
    }

    isImporting.value = true;
    try {
        const imported = await importAlbum(album);
        pastedData.value = "";
        emit('albumImported', imported);
    } catch (err) {
        errorMessage.value = err.message;
    }
    isImporting.value = false;
}
</script>

<style lang="scss" scoped>
.trigger {
    @apply w-full flex items-center gap-2 p-6 text-left font-semibold;

    & .hint {
        @apply text-sm font-normal text-muted-foreground hidden sm:inline;
    }
}
.content {
    @apply flex flex-col gap-6 pt-0 text-sm;

    & section {
        @apply flex flex-col gap-2;
    }

    & h3 {
        @apply font-semibold text-base;
    }

    & .steps {
        @apply list-disc pl-5 text-muted-foreground flex flex-col gap-1;
    }

    & code {
        @apply rounded bg-muted px-1 py-0.5 text-xs;
    }

    & .paste {
        @apply w-full h-28 rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring;
        font-family: ui-monospace, monospace;
    }
}
</style>
