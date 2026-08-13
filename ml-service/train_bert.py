import os
import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from transformers import AutoTokenizer, AutoModelForSequenceClassification, get_linear_schedule_with_warmup
from torch.optim import AdamW
import numpy as np

print("==========================================================")
print("  TRAINING BERT SEQUENCE CLASSIFICATION MODEL FOR EMAIL PHISHING ")
print("==========================================================")

# 1. Comprehensive Dataset of Phishing & Legitimate Emails
raw_data = [
    # Legitimate Emails (Label 0)
    ("Q3 Benefits Enrollment Guidelines and Schedule", "Dear Team, Please review the attached benefits enrollment guide for Q3. If you have any questions, reach out to HR.", "hr@acme-corp.com", 0),
    ("Weekly Engineering Sync Notes", "Hi team, Here are the action items from today's sync meeting. Thanks for your hard work.", "tech-lead@acme-corp.com", 0),
    ("Quarterly Financial Report Draft", "Attached is the draft financial report for Q2. Please review and provide your comments before Friday.", "finance@acme-corp.com", 0),
    ("Project Milestone Achieved", "Congratulations everyone on reaching our product release milestone! Great job.", "pm@acme-corp.com", 0),
    ("All-Hands Meeting Invitation", "Please join us for the quarterly all-hands meeting this Thursday at 2 PM in the main conference room.", "events@acme-corp.com", 0),
    ("IT Maintenance Scheduled Notice", "Routine server maintenance will take place this Saturday from 2 AM to 4 AM. Systems will be briefly offline.", "it@acme-corp.com", 0),
    ("Security Awareness Update", "Here is your monthly security awareness newsletter with tip on identifying phishing.", "security@acme-corp.com", 0),
    ("Team Lunch This Friday", "Hey team, joining for lunch this Friday at the new bistro downtown. Let me know if you can make it.", "alex@acme-corp.com", 0),
    
    # Phishing Emails (Label 1)
    ("URGENT: Account Suspension Notice within 24 Hours", "Your bank account has been flagged for unauthorized activity. You must click here immediately to verify your credentials or your account will be permanently suspended.", "security@paypa1-support.com", 1),
    ("Action Required: CEO Wire Transfer Request", "Please process an urgent wire transfer of $45,000 to the attached vendor account immediately. Confidential inquiry.", "ceo-desk@executive-mail.com", 1),
    ("Security Alert: Unauthorized Login Detected", "We detected a suspicious login attempt from an unknown device. Click the link below to change your password immediately.", "alert@login-verify-security.xyz", 1),
    ("Payroll Direct Deposit System Update Required", "All employees must re-verify their direct deposit information by clicking the secure link below or payment will be delayed.", "payroll-update@acme-portal-verify.top", 1),
    ("IT Helpdesk: Password Expiry Warning", "Your corporate email password expires today. Click here to keep your current password and prevent lock-out.", "support@it-acme-helpdesk.zip", 1),
    ("Invoice Overdue: Immediate Payment Required", "Attached is overdue invoice #98412. Failure to settle balance within 12 hours will incur legal penalties.", "billing@overdue-collection-service.work", 1),
    ("Unusual Activity on Your Account", "We noticed suspicious attempts on your credit card. Sign in to your security center now to secure your funds.", "account-security@bank-alert-update.cf", 1),
    ("Document Shared with You via Drive", "Important financial spreadsheet has been shared with you. Sign in with your corporate credentials to view.", "share-notify@cloud-document-access.tk", 1)
]

# 2. Tokenizer Setup
from transformers import BertTokenizer, BertForSequenceClassification

MODEL_NAME = "bert-base-uncased"
print(f"Loading Base BERT Model & Tokenizer: {MODEL_NAME}...")
tokenizer = BertTokenizer.from_pretrained(MODEL_NAME, use_fast=False)
model = BertForSequenceClassification.from_pretrained(MODEL_NAME, num_labels=2)

class EmailDataset(Dataset):
    def __init__(self, data, tokenizer, max_len=128):
        self.texts = [f"Subject: {sub} | Sender: {snd} | Body: {bdy}" for sub, bdy, snd, _ in data]
        self.labels = [lbl for _, _, _, lbl in data]
        self.tokenizer = tokenizer
        self.max_len = max_len

    def __len__(self):
        return len(self.texts)

    def __getitem__(self, idx):
        text = self.texts[idx]
        label = self.labels[idx]
        encoding = self.tokenizer(
            text,
            truncation=True,
            max_length=self.max_len,
            padding="max_length",
            return_tensors="pt"
        )
        return {
            'input_ids': encoding['input_ids'].flatten(),
            'attention_mask': encoding['attention_mask'].flatten(),
            'labels': torch.tensor(label, dtype=torch.long)
        }

dataset = EmailDataset(raw_data, tokenizer)
dataloader = DataLoader(dataset, batch_size=4, shuffle=True)

# 3. Fine-tuning Setup
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"Training BERT Model on Device: {device}")
model.to(device)

optimizer = AdamW(model.parameters(), lr=5e-5)
epochs = 8
total_steps = len(dataloader) * epochs
scheduler = get_linear_schedule_with_warmup(optimizer, num_warmup_steps=0, num_training_steps=total_steps)

# 4. PyTorch Training Loop
model.train()
for epoch in range(epochs):
    total_loss = 0
    correct = 0
    total = 0
    for batch in dataloader:
        optimizer.zero_grad()
        input_ids = batch['input_ids'].to(device)
        attention_mask = batch['attention_mask'].to(device)
        labels = batch['labels'].to(device)

        outputs = model(input_ids, attention_mask=attention_mask, labels=labels)
        loss = outputs.loss
        loss.backward()
        optimizer.step()
        scheduler.step()

        total_loss += loss.item()
        preds = torch.argmax(outputs.logits, dim=1)
        correct += (preds == labels).sum().item()
        total += labels.size(0)

    acc = (correct / total) * 100
    print(f"Epoch {epoch+1}/{epochs} | Loss: {total_loss/len(dataloader):.4f} | Accuracy: {acc:.2f}%")

# 5. Model Evaluation
model.eval()
print("\n--- BERT Model Inference Evaluation ---")
test_samples = [
    ("Quarterly Financial Report Draft", "Attached is the draft financial report for Q2.", "finance@acme-corp.com"),
    ("URGENT: Account Suspension Notice within 24 Hours", "Your bank account has been flagged. Click here immediately.", "security@paypa1-support.com")
]

for sub, bdy, snd in test_samples:
    text = f"Subject: {sub} | Sender: {snd} | Body: {bdy}"
    inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=128, padding=True).to(device)
    with torch.no_grad():
        outputs = model(**inputs)
        probs = torch.softmax(outputs.logits, dim=1)[0]
        phish_prob = probs[1].item()
        print(f"Sample: '{sub}' -> Phishing Probability: {phish_prob*100:.2f}% (Predicted: {'PHISHING' if phish_prob > 0.5 else 'SAFE'})")

# 6. Save Fine-tuned Model and Tokenizer
SAVE_PATH = os.path.join(os.path.dirname(__file__), "models", "bert_phishing_model")
os.makedirs(SAVE_PATH, exist_ok=True)
model.save_pretrained(SAVE_PATH)
tokenizer.save_pretrained(SAVE_PATH)

print(f"\nSUCCESS: Saved Fine-tuned BERT Model & Tokenizer to: {SAVE_PATH}")
print("==========================================================")
