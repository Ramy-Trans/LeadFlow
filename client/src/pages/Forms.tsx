import { Layout } from "@/components/Layout";
import { useForms, useCreateForm, useDeleteForm } from "@/hooks/use-forms";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Plus, Code, Copy, Trash2, Check, ExternalLink } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Forms() {
  const { data: forms = [], isLoading } = useForms();
  const createForm = useCreateForm();
  const deleteForm = useDeleteForm();
  const [newFormName, setNewFormName] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { toast } = useToast();

  const API_DOMAIN = window.location.origin.replace("3000", "5000"); // Development setup

  const handleCreate = async () => {
    if (!newFormName.trim()) return;
    
    createForm.mutate(newFormName, {
      onSuccess: () => {
        setNewFormName("");
        setIsCreateOpen(false);
        toast({
          title: "Form created",
          description: "Your form has been created successfully",
        });
      },
      onError: (error: any) => {
        const errorData = error?.response?.data;
        
        // Check if it's a form limit error
        if (errorData?.code === "FORM_LIMIT_REACHED") {
          toast({
            title: "Form Limit Reached",
            description: errorData.message,
            variant: "destructive",
            action: (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.href = "/pricing"}
              >
                Upgrade
              </Button>
            ),
          });
        } else {
          toast({
            title: "Error",
            description: error.message || "Failed to create form",
            variant: "destructive",
          });
        }
      },
    });
  };

  const handleDelete = async (formId: string) => {
    if (!confirm("Are you sure you want to delete this form?")) return;
    
    deleteForm.mutate(formId, {
      onSuccess: () => {
        toast({
          title: "Form deleted",
          description: "The form has been deleted successfully",
        });
      },
    });
  };

  const copyToClipboard = (text: string, formId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(formId);
    toast({
      title: "Copied!",
      description: "Embed code copied to clipboard",
    });
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getEmbedCode = (formId: string) => {
    return `<form method="POST" action="${API_DOMAIN}/api/forms/submit/${formId}">
  <input type="text" name="name" placeholder="Your Name" required />
  <input type="email" name="email" placeholder="Your Email" />
  <input type="tel" name="phone" placeholder="Your Phone" />
  <textarea name="message" placeholder="Your Message"></textarea>
  <input type="hidden" name="source" value="website" />
  <button type="submit">Submit</button>
</form>`;
  };

  const getEmbedCodeWithRedirect = (formId: string) => {
    return `<form method="POST" action="${API_DOMAIN}/api/forms/submit/${formId}?redirect=https://yoursite.com/thank-you">
  <input type="text" name="name" placeholder="Your Name" required />
  <input type="email" name="email" placeholder="Your Email" />
  <input type="tel" name="phone" placeholder="Your Phone" />
  <textarea name="message" placeholder="Your Message"></textarea>
  <input type="hidden" name="source" value="website" />
  <button type="submit">Submit</button>
</form>`;
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-display font-bold tracking-tight">Forms</h2>
            <p className="text-muted-foreground mt-1">
              Create and manage lead capture forms for your website
            </p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl">
                <Plus className="w-4 h-4 mr-2" />
                New Form
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Form</DialogTitle>
                <DialogDescription>
                  Give your form a name to identify it in your dashboard
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="form-name">Form Name</Label>
                  <Input
                    id="form-name"
                    placeholder="e.g., Contact Form, Newsletter Signup"
                    value={newFormName}
                    onChange={(e) => setNewFormName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                  />
                </div>
                <Button 
                  onClick={handleCreate} 
                  disabled={createForm.isPending || !newFormName.trim()}
                  className="w-full"
                >
                  {createForm.isPending ? "Creating..." : "Create Form"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {forms.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Code className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No forms yet</h3>
              <p className="text-muted-foreground text-center mb-4">
                Create your first form to start collecting leads
              </p>
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create Form
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {forms.map((form) => (
              <Card key={form.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {form.name}
                        {form.active && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                            Active
                          </span>
                        )}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        Form ID: <code className="text-xs bg-muted px-1 py-0.5 rounded">{form.id}</code>
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(form.id)}
                      disabled={deleteForm.isPending}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Basic Embed */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="text-sm font-semibold">Basic Embed Code</Label>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(getEmbedCode(form.id), form.id + "-basic")}
                      >
                        {copiedId === form.id + "-basic" ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    <pre className="bg-muted p-4 rounded-lg text-xs overflow-x-auto">
                      <code>{getEmbedCode(form.id)}</code>
                    </pre>
                  </div>

                  {/* Embed with Redirect */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="text-sm font-semibold flex items-center gap-2">
                        With Custom Thank You Page
                        <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
                      </Label>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(getEmbedCodeWithRedirect(form.id), form.id + "-redirect")}
                      >
                        {copiedId === form.id + "-redirect" ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    <pre className="bg-muted p-4 rounded-lg text-xs overflow-x-auto">
                      <code>{getEmbedCodeWithRedirect(form.id)}</code>
                    </pre>
                    <p className="text-xs text-muted-foreground mt-2">
                      Replace <code className="bg-muted px-1 py-0.5 rounded">https://yoursite.com/thank-you</code> with your actual thank you page URL
                    </p>
                  </div>

                  {/* Submission Endpoint */}
                  <div className="pt-4 border-t">
                    <Label className="text-sm font-semibold mb-2 block">Direct API Endpoint</Label>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 bg-muted px-3 py-2 rounded text-xs">
                        POST {API_DOMAIN}/api/forms/submit/{form.id}
                      </code>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(`${API_DOMAIN}/api/forms/submit/${form.id}`, "_blank")}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
