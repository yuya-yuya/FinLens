import os
from pathlib import Path

import requests
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("EDINET_API_KEY")
BASE_URL = "https://api.edinet-fsa.go.jp/api/v2"
DATA_DIR = Path(__file__).resolve().parents[2] / "data"

if not API_KEY:
    raise RuntimeError("EDINET_API_KEY is not set")


def get_documents(date: str) -> dict:
    """指定日の開示書類一覧を取得する。"""

    url = f"{BASE_URL}/documents.json"

    params = {
        "date": date,
        "type": 2,
        "Subscription-Key": API_KEY,
    }

    response = requests.get(url, params=params, timeout=30)

    if response.status_code != 200:
        raise RuntimeError(
            f"EDINET HTTP error: {response.status_code}"
        )

    data = response.json()
    metadata = data.get("metadata", {})

    if str(metadata.get("status")) != "200":
        raise RuntimeError(
            f"EDINET API error: {metadata.get('status')}"
        )

    return data


def filter_annual_reports(
    documents: list,
    sec_code: str | None = None,
) -> list:
    """証券コードを持つ企業の有価証券報告書を抽出する。"""

    reports = [
        document
        for document in documents
        if document.get("docTypeCode") == "120"
        and document.get("pdfFlag") == "1"
        and document.get("secCode")
        and document.get("formCode") == "030000"
    ]

    if sec_code:
        reports = [
            report
            for report in reports
            if report["secCode"][:4] == sec_code
        ]

    return reports


def download_pdf(doc_id: str) -> Path:
    """指定された書類IDのPDFをダウンロードする。"""

    url = f"{BASE_URL}/documents/{doc_id}"

    params = {
        "type": 2,
        "Subscription-Key": API_KEY,
    }

    response = requests.get(url, params=params, timeout=60)

    if response.status_code != 200:
        raise RuntimeError(
            f"PDF download error: {response.status_code}"
        )

    if not response.headers.get("Content-Type", "").startswith(
        "application/pdf"
    ):
        raise RuntimeError("Response is not a PDF")

    DATA_DIR.mkdir(parents=True, exist_ok=True)

    file_path = DATA_DIR / f"{doc_id}.pdf"
    file_path.write_bytes(response.content)

    return file_path


if __name__ == "__main__":
    data = get_documents("2026-06-26")
    documents = data.get("results", [])

    reports = filter_annual_reports(documents, "9766")

    print(f"全書類数: {len(documents)}")
    print(f"対象企業の有価証券報告書数: {len(reports)}")

    for report in reports:
        print("--------------------")
        print(f"書類ID: {report.get('docID')}")
        print(f"企業名: {report.get('filerName')}")
        print(f"証券コード: {report.get('secCode')}")
        print(f"書類名: {report.get('docDescription')}")

        file_path = download_pdf(report["docID"])

        print(f"保存先: {file_path}")
        print("PDFダウンロード完了")
