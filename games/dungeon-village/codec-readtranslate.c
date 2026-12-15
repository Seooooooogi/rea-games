
int kairo_unity_util_StreamUtil__ReadTranslate(int param_1)

{
  char cVar1;
  int iVar2;
  int iVar3;
  undefined4 uVar4;
  
  if (DAT_11157ffc == '\0') {
    thunk_FUN_10123820(&DAT_110f8874);
    thunk_FUN_10123820(&DAT_110f891c);
    thunk_FUN_10123820(&DAT_110f77b4);
    thunk_FUN_10123820(&DAT_110fe990);
    thunk_FUN_10123820(&DAT_11100e48);
    thunk_FUN_10123820(&DAT_1110257c);
    thunk_FUN_10123820(&DAT_110ee300);
    thunk_FUN_10123820(&DAT_110ed9c4);
    thunk_FUN_10123820(&DAT_110fc0d8);
    thunk_FUN_10123820(&DAT_110fbf4c);
    thunk_FUN_10123820(&DAT_110fbf78);
    thunk_FUN_10123820(&DAT_110f3ac0);
    thunk_FUN_10123820(&DAT_110fc7b8);
    thunk_FUN_10123820(&DAT_11103020);
    thunk_FUN_10123820(&DAT_111030a4);
    thunk_FUN_10123820(&DAT_110f3d0c);
    thunk_FUN_10123820(&DAT_111027e0);
    thunk_FUN_10123820(&DAT_110ff138);
    thunk_FUN_10123820(&DAT_110fb91c);
    DAT_11157ffc = '\x01';
  }
  if (*(int *)(DAT_11100e48 + 0x74) == 0) {
    il2cpp_runtime_class_init(DAT_11100e48);
  }
  if (*(char *)(*(int *)(DAT_11100e48 + 0x5c) + 0xc) != '\0') {
    if (*(int *)(DAT_11100e48 + 0x74) == 0) {
      il2cpp_runtime_class_init(DAT_11100e48);
    }
    if (**(int **)(DAT_11100e48 + 0x5c) == 0) {
      if (*(int *)(DAT_110f77b4 + 0x74) == 0) {
        il2cpp_runtime_class_init(DAT_110f77b4);
      }
      if (DAT_11155320 == '\0') {
        thunk_FUN_10123820(&DAT_110f77b4);
        DAT_11155320 = '\x01';
      }
      if (*(int *)(DAT_110f77b4 + 0x74) == 0) {
        il2cpp_runtime_class_init(DAT_110f77b4);
      }
      iVar3 = **(int **)(DAT_110f77b4 + 0x5c);
      if (*(int *)(DAT_110ed9c4 + 0x74) == 0) {
        il2cpp_runtime_class_init(DAT_110ed9c4);
      }
      iVar2 = *(int *)(*(int *)(DAT_110ed9c4 + 0x5c) + 4);
      if (iVar2 == 0) {
        if (*(int *)(DAT_110ed9c4 + 0x74) == 0) {
          il2cpp_runtime_class_init(DAT_110ed9c4);
        }
        uVar4 = **(undefined4 **)(DAT_110ed9c4 + 0x5c);
        iVar2 = FUN_1010b010(DAT_1110257c);
        if (iVar2 == 0) goto LAB_1086333e;
        Steamworks_ISteamMatchmakingPingResponse_ServerFailedToRespond___ctor
                  (iVar2,uVar4,DAT_110ee300,0);
        *(int *)(*(int *)(DAT_110ed9c4 + 0x5c) + 4) = iVar2;
        FUN_1010a9f0(*(int *)(DAT_110ed9c4 + 0x5c) + 4,iVar2);
      }
      if (iVar3 == 0) goto LAB_1086333e;
      kairo_unity_ui_IApplication__RunOnUiThread(iVar3,iVar2,1,0);
    }
    if ((param_1 != 0) && (*(int *)(param_1 + 8) < 0x80)) {
      if (*(int *)(DAT_110fe990 + 0x74) == 0) {
        il2cpp_runtime_class_init(DAT_110fe990);
      }
      cVar1 = System_Text_RegularExpressions_Regex__IsMatch(param_1,DAT_111027e0,0);
      if ((((cVar1 != '\0') &&
           (cVar1 = System_String__StartsWith(param_1,DAT_110f3ac0,0), cVar1 == '\0')) &&
          (cVar1 = System_String__StartsWith(param_1,DAT_110f3d0c,0), cVar1 == '\0')) &&
         (cVar1 = System_String__StartsWith(param_1,DAT_110ff138,0), cVar1 == '\0')) {
        iVar3 = System_String__Replace(param_1,DAT_110fc7b8,DAT_110fc0d8,0);
        if (((iVar3 != 0) &&
            (iVar3 = System_String__Replace(iVar3,DAT_110fc0d8,DAT_11103020,0), iVar3 != 0)) &&
           (iVar3 = System_String__Replace(iVar3,DAT_110fbf78,DAT_111030a4,0), iVar3 != 0)) {
          uVar4 = System_String__Replace(iVar3,DAT_110fbf4c,DAT_110fb91c,0);
          if (*(int *)(DAT_11100e48 + 0x74) == 0) {
            il2cpp_runtime_class_init(DAT_11100e48);
          }
          if (**(int **)(DAT_11100e48 + 0x5c) != 0) {
            cVar1 = System_Collections_Generic_Dictionary<char,_object>__ContainsKey
                              (**(int **)(DAT_11100e48 + 0x5c),uVar4,DAT_110f8874);
            if (cVar1 == '\0') {
              return param_1;
            }
            if (*(int *)(DAT_11100e48 + 0x74) == 0) {
              il2cpp_runtime_class_init(DAT_11100e48);
            }
            if (((**(int **)(DAT_11100e48 + 0x5c) != 0) &&
                (iVar3 = System_Collections_Generic_Dictionary<object,_Color32>__get_Item
                                   (**(int **)(DAT_11100e48 + 0x5c),uVar4,DAT_110f891c), iVar3 != 0)
                ) && (iVar3 = System_String__Replace(iVar3,DAT_11103020,DAT_110fc0d8,0), iVar3 != 0)
               ) {
              iVar3 = System_String__Replace(iVar3,DAT_111030a4,DAT_110fbf78,0);
              return iVar3;
            }
          }
        }
LAB_1086333e:
                    /* WARNING: Subroutine does not return */
        thunk_FUN_10148f80();
      }
    }
  }
  return param_1;
}

