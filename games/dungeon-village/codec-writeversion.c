/* Ghidra 12.1.4, x86 PE 9cf4bb10d55afe6898bf9b82d9016d328cce623a7e4743623eb3df720b55ab1a
   batch_decompile ev_fdfaa0906022b7dd7ffd133d9767f1cac27f20eece873254eef0b77771f96a81
   0x10868c90; shared stub labels are not evidence of Steam use. */
int kairo_unity_util_StreamUtil__WriteVersion(int *param_1,undefined4 param_2)
{
  int iVar1;

  if (DAT_11157ffe == '\0') {
    thunk_FUN_10123820(&DAT_11100e48);
    thunk_FUN_10123820(&DAT_110ed9ec);
    DAT_11157ffe = '\x01';
  }
  if (*(int *)(DAT_11100e48 + 0x74) == 0) {
    il2cpp_runtime_class_init(DAT_11100e48);
  }
  iVar1 = *(int *)(*(int *)(DAT_11100e48 + 0x5c) + 0x10);
  if (DAT_11157fe3 == '\0') {
    thunk_FUN_10123820(&DAT_11100e48);
    DAT_11157fe3 = '\x01';
  }
  if (iVar1 != 0) {
    if (*(int *)(iVar1 + 0xc) != 0) {
      if (param_1 == (int *)0x0) goto LAB_10868d5f;
      (**(code **)(*param_1 + 0xfc))(param_1,iVar1,*(undefined4 *)(*param_1 + 0x100));
    }
    kairo_unity_util_StreamUtil__WriteInt(param_1,param_2,0);
    iVar1 = FUN_1010b010(DAT_110ed9ec);
    if (iVar1 != 0) {
      Steamworks_InteropHelp__TestIfPlatformSupported(iVar1,0);
      *(undefined4 *)(iVar1 + 8) = 0;
      FUN_1010a9f0((undefined4 *)(iVar1 + 8),0);
      return iVar1;
    }
  }
LAB_10868d5f:
                    /* WARNING: Subroutine does not return */
  thunk_FUN_10148f80();
}

/* 0x108482e0 */
void java_io_InputStream__PushVersion(int param_1,undefined4 param_2)
{
  if (DAT_11157e25 == '\0') {
    thunk_FUN_10123820(&DAT_110e97f4);
    DAT_11157e25 = '\x01';
  }
  if (*(int *)(param_1 + 0x18) != 0) {
    System_Collections_Generic_Stack<int>__Push(*(int *)(param_1 + 0x18),param_2,DAT_110e97f4);
    *(undefined4 *)(param_1 + 0x1c) = param_2;
    return;
  }
                    /* WARNING: Subroutine does not return */
  thunk_FUN_10148f80();
}

/* 0x1072df60: XGameSaveManager.Write(containerName, data) */
void kairo_unity_io_XGameSaveManager__Write(void)
{
  if (DAT_11157728 == '\0') {
    thunk_FUN_10123820(&DAT_110eeee0);
    DAT_11157728 = '\x01';
  }
  return;
}

/* 0x101c9750: shared with Write(containerName, name, data) in script.json */
void Steamworks_InteropHelp__TestIfPlatformSupported(void)
{
  return;
}
