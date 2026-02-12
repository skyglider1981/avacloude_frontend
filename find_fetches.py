#!/usr/bin/env python3
import os
import sys

def find_files():
    """Найти все файлы фронтенда"""
    for root, dirs, files in os.walk('.'):
        if 'node_modules' in root or '.git' in root:
            continue
        for file in files:
            if file.endswith(('.tsx', '.jsx', '.ts', '.js')):
                yield os.path.join(root, file)

def check_file(filepath):
    """Проверить один файл
