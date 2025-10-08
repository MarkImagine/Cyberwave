"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Slider } from "@/components/ui/slider"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Loader2 } from "lucide-react"
import type { StyleCard, Document, Draft } from "@/lib/types"
import { DraftCard } from "@/components/draft-card"
import { ExportDialog } from "@/components/export-dialog"
import { RegenerateDialog } from "@/components/regenerate-dialog"
import { useToast } from "@/hooks/use-toast"

interface MainPanelProps {
  styles: StyleCard[]
  documents: Document[]
  drafts: Draft[]
  selectedStyle: string | null
  onStyleSelected: (styleId: string | null) => void
  selectedDocuments: string[]
  onDocumentToggle: (documentId: string) => void
  onDraftInspect: (draft: Draft) => void
  onDraftRegenerate: (draftId: string) => void
  onExpandToThread: (draftId: string) => void
  onDraftsGenerated: (drafts: Draft[]) => void
  onDraftAdded: (draft: Draft) => void
  prompt: string
  onPromptChange: (prompt: string) => void
  humanness: number
  onHumannessChange: (humanness: number) => void
  boldness: number
  onBoldnessChange: (boldness: number) => void
}

export function MainPanel({
  styles,
  documents,
  drafts,
  selectedStyle,
  onStyleSelected,
  selectedDocuments,
  onDraftInspect,
  onDraftRegenerate,
  onExpandToThread,
  onDraftsGenerated,
  onDraftAdded,
  prompt,
  onPromptChange,
  humanness,
  onHumannessChange,
  boldness,
  onBoldnessChange,
}: MainPanelProps) {
  const [generating, setGenerating] = useState(false)
  const [regenerateDialogOpen, setRegenerateDialogOpen] = useState(false)
  const [regeneratingDraft, setRegeneratingDraft] = useState<Draft | null>(null)
  const [regenerating, setRegenerating] = useState(false)
  const { toast } = useToast()

  const handleGenerate = async () => {
    if (!selectedStyle) {
      toast({
        title: "Style required",
        description: "Please select a reference style first",
        variant: "destructive",
      })
      return
    }

    if (!prompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please enter a topic or prompt",
        variant: "destructive",
      })
      return
    }

    setGenerating(true)
    try {
      const response = await fetch("/api/generate-drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          styleId: selectedStyle,
          documentIds: selectedDocuments,
          humanness: humanness,
          boldness: boldness,
          styles,
          documents,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to generate drafts")
      }

      const data = await response.json()
      onDraftsGenerated(data.drafts)

      toast({
        title: "Drafts generated",
        description: `Created ${data.drafts.length} draft variations`,
      })
    } catch (error) {
      toast({
        title: "Generation failed",
        description: "Failed to generate drafts. Please try again.",
        variant: "destructive",
      })
    } finally {
      setGenerating(false)
    }
  }

  const handleDraftRegenerate = (draftId: string) => {
    const draft = drafts.find((d) => d.id === draftId)
    if (draft) {
      setRegeneratingDraft(draft)
      setRegenerateDialogOpen(true)
    }
  }

  const handleRegenerateConfirm = async (toneAdjustment: string | null) => {
    if (!regeneratingDraft) return

    setRegenerating(true)
    try {
      const response = await fetch("/api/regenerate-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draft: regeneratingDraft,
          toneAdjustment,
          styles,
          documents,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to regenerate draft")
      }

      const data = await response.json()
      onDraftAdded(data.draft)

      toast({
        title: "Draft regenerated",
        description: "New variation has been added",
      })

      setRegenerateDialogOpen(false)
      setRegeneratingDraft(null)
    } catch (error) {
      toast({
        title: "Regeneration failed",
        description: "Failed to regenerate draft. Please try again.",
        variant: "destructive",
      })
    } finally {
      setRegenerating(false)
    }
  }

  const handleExpandToThread = async (draftId: string) => {
    const draft = drafts.find((d) => d.id === draftId)
    if (!draft) return

    try {
      const response = await fetch("/api/expand-to-thread", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draft,
          styles,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to expand to thread")
      }

      const data = await response.json()
      onDraftsGenerated(data.thread)

      toast({
        title: "Thread created",
        description: `Expanded into ${data.thread.length} tweets`,
      })
    } catch (error) {
      toast({
        title: "Thread expansion failed",
        description: "Failed to expand to thread. Please try again.",
        variant: "destructive",
      })
    }
  }

  const getHumannessLabel = (value: number) => {
    if (value < 33) return "Concise"
    if (value > 66) return "Conversational"
    return "Balanced"
  }

  const getBoldnessLabel = (value: number) => {
    if (value < 33) return "Safe"
    if (value > 66) return "Spicy"
    return "Balanced"
  }

  return (
    <>
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="border-b border-border bg-card px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Generate Drafts</h2>
              <p className="text-sm text-muted-foreground mt-1">Create style-matched tweets from your documents</p>
            </div>
            {drafts.length > 0 && (
              <Link href="/drafts">
                <Badge
                  variant="default"
                  className="text-base px-4 py-2 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  {drafts.length} Draft{drafts.length !== 1 ? "s" : ""}
                </Badge>
              </Link>
            )}
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-6 space-y-6 max-w-4xl">
            {/* Generation Form */}
            <Card className="p-6 space-y-6">
              <div className="space-y-2">
                <Label htmlFor="style">Style</Label>
                <Select value={selectedStyle || undefined} onValueChange={onStyleSelected}>
                  <SelectTrigger id="style">
                    <SelectValue placeholder="Select a reference account" />
                  </SelectTrigger>
                  <SelectContent>
                    {styles.length === 0 ? (
                      <SelectItem value="none" disabled>
                        No styles available
                      </SelectItem>
                    ) : (
                      styles.map((style) => (
                        <SelectItem key={style.id} value={style.id}>
                          {style.handle} - {style.displayName}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="prompt">Prompt</Label>
                <Textarea
                  id="prompt"
                  placeholder="What would you like to tweet about? (e.g., 'asset unification', 'AI-powered tracking')"
                  className="min-h-24 resize-none"
                  value={prompt}
                  onChange={(e) => onPromptChange(e.target.value)}
                  disabled={generating}
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Humanness</Label>
                    <span className="text-xs text-muted-foreground">{getHumannessLabel(humanness)}</span>
                  </div>
                  <Slider
                    value={[humanness]}
                    onValueChange={(value) => onHumannessChange(value[0])}
                    max={100}
                    step={1}
                    disabled={generating}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Concise</span>
                    <span>Conversational</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Boldness</Label>
                    <span className="text-xs text-muted-foreground">{getBoldnessLabel(boldness)}</span>
                  </div>
                  <Slider
                    value={[boldness]}
                    onValueChange={(value) => onBoldnessChange(value[0])}
                    max={100}
                    step={1}
                    disabled={generating}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Safe</span>
                    <span>Spicy</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Reference Documents</Label>
                {selectedDocuments.length > 0 ? (
                  <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-muted/50">
                    {selectedDocuments.map((docId) => {
                      const doc = documents.find((d) => d.id === docId)
                      if (!doc) return null
                      return (
                        <Badge key={docId} variant="secondary" className="gap-1">
                          {doc.name}
                        </Badge>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Select documents from the sidebar to reference them in your drafts
                  </p>
                )}
              </div>

              <Button className="w-full" size="lg" onClick={handleGenerate} disabled={generating}>
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Drafts
                  </>
                )}
              </Button>
            </Card>

            {/* Drafts Grid */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-xl font-semibold">Generated Drafts</h3>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {drafts.length === 0
                      ? "Your generated drafts will appear here"
                      : `${drafts.length} draft${drafts.length !== 1 ? "s" : ""} ready to use (newest first)`}
                  </p>
                </div>
                <div className="flex items-center gap-2">{drafts.length > 0 && <ExportDialog drafts={drafts} />}</div>
              </div>

              {drafts.length === 0 ? (
                <Card className="p-12 text-center bg-muted/30">
                  <div className="flex flex-col items-center gap-4 text-muted-foreground">
                    <Sparkles className="h-12 w-12 opacity-50" />
                    <div>
                      <p className="text-base font-medium">No drafts yet</p>
                      <p className="text-sm mt-1">Fill out the form above and click Generate Drafts to get started</p>
                    </div>
                  </div>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {drafts.map((draft, index) => (
                    <div key={draft.id}>
                      <div className="text-xs font-medium text-muted-foreground mb-2">
                        Draft #{drafts.length - index}
                      </div>
                      <DraftCard
                        draft={draft}
                        onInspect={onDraftInspect}
                        onRegenerate={handleDraftRegenerate}
                        onExpandToThread={handleExpandToThread}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </ScrollArea>
      </main>

      <RegenerateDialog
        open={regenerateDialogOpen}
        onOpenChange={setRegenerateDialogOpen}
        onRegenerate={handleRegenerateConfirm}
        loading={regenerating}
      />
    </>
  )
}
